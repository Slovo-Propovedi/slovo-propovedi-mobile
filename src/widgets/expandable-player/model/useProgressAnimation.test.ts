import { act, renderHook } from '@testing-library/react-native'
import { useRef } from 'react'
import * as Reanimated from 'react-native-reanimated'
import { makeMutable, withTiming } from 'react-native-reanimated'
import { EXPAND_DURATION_MS } from './expandDurations'
import { setExpandGestureActive } from './expandGestureActivity'
import { useProgressAnimation } from './useProgressAnimation'

const mockedWithTiming = withTiming as jest.Mock

// The shared Reanimated mock's useSharedValue creates a new mutable per render,
// which re-runs effects whose deps include the shared value (production keeps
// one stable object). Mirror production stability for the multi-render settle
// timeline test.
const stabilizeSharedValues = () =>
  jest.spyOn(Reanimated, 'useSharedValue').mockImplementation(((initial: number) => {
    const ref = useRef<{ value: number } | undefined>(undefined)
    if (!ref.current) ref.current = makeMutable(initial)
    return ref.current
  }) as unknown as typeof Reanimated.useSharedValue)

describe('useProgressAnimation', () => {
  beforeEach(() => {
    mockedWithTiming.mockClear()
    setExpandGestureActive(false)
  })

  test('settles an expand immediately when a gesture already reached fullscreen', async () => {
    mockedWithTiming.mockImplementation((_toValue, _config, callback) => {
      if (typeof callback === 'function') callback(false)
      return 1
    })
    const progress = makeMutable(0)
    const { rerender, result } = await renderHook(
      ({ expanded }: { expanded: boolean }) => useProgressAnimation(expanded, progress),
      { initialProps: { expanded: false } },
    )

    // A quick swipe-up carried the sheet to fullscreen before the atom flip.
    progress.value = 1
    mockedWithTiming.mockClear()

    await rerender({ expanded: true })

    expect(result.current.settledExpanded).toBe(true)
    expect(mockedWithTiming).not.toHaveBeenCalled()
  })

  test('settles a collapse immediately when a gesture already reached the pill', async () => {
    mockedWithTiming.mockImplementation((_toValue, _config, callback) => {
      if (typeof callback === 'function') callback(false)
      return 0
    })
    const progress = makeMutable(1)
    const { rerender, result } = await renderHook(
      ({ expanded }: { expanded: boolean }) => useProgressAnimation(expanded, progress),
      { initialProps: { expanded: true } },
    )

    progress.value = 0
    mockedWithTiming.mockClear()

    await rerender({ expanded: false })

    expect(result.current.settledExpanded).toBe(false)
    expect(mockedWithTiming).not.toHaveBeenCalled()
  })

  test('keeps the timing when the flight starts from a partial drag', async () => {
    const callbacks: Array<(finished: boolean) => void> = []
    mockedWithTiming.mockImplementation((toValue, _config, callback) => {
      if (typeof callback === 'function') callbacks.push(callback)
      return toValue
    })
    const progress = makeMutable(0)
    const { rerender, result } = await renderHook(
      ({ expanded }: { expanded: boolean }) => useProgressAnimation(expanded, progress),
      { initialProps: { expanded: false } },
    )

    progress.value = 0.4
    mockedWithTiming.mockClear()
    await rerender({ expanded: true })

    expect(mockedWithTiming).toHaveBeenCalledWith(
      1,
      { duration: EXPAND_DURATION_MS },
      expect.any(Function),
    )
    expect(result.current.settledExpanded).toBe(false)
    expect(result.current.settledExpandedSv.value).toBe(false)

    await act(async () => {
      callbacks[0]?.(true)
    })

    expect(result.current.settledExpanded).toBe(true)
    expect(result.current.settledExpandedSv.value).toBe(true)
  })

  test('skips a settle commit queued behind a new drag and commits at rest after it ends', async () => {
    const callbacks: Array<(finished: boolean) => void> = []
    mockedWithTiming.mockImplementation((toValue, _config, callback) => {
      if (typeof callback === 'function') callbacks.push(callback)
      return toValue
    })
    type Reaction = (
      current: { active: boolean; value: number },
      previous?: { active: boolean; value: number },
    ) => void
    let reaction: Reaction | undefined
    const spy = jest.spyOn(Reanimated, 'useAnimatedReaction').mockImplementation(((
      _prepare: unknown,
      react: Reaction,
    ) => {
      reaction = react
    }) as unknown as typeof Reanimated.useAnimatedReaction)
    const progress = makeMutable(0)
    const { rerender, result } = await renderHook(
      ({ expanded }: { expanded: boolean }) => useProgressAnimation(expanded, progress),
      { initialProps: { expanded: true } },
    )

    expect(result.current.settledExpanded).toBe(true)
    setExpandGestureActive(true)
    await rerender({ expanded: false })
    await act(async () => {
      callbacks[0]?.(true)
    })
    expect(progress.value).toBe(0)
    // The collapse settle reached JS while the new drag owned the flight.
    expect(result.current.settledExpanded).toBe(true)
    expect(result.current.settledExpandedSv.value).toBe(true)

    await act(async () => {
      setExpandGestureActive(false)
      reaction?.({ active: false, value: 0 }, { active: true, value: 0 })
    })

    expect(result.current.settledExpanded).toBe(false)
    expect(result.current.settledExpandedSv.value).toBe(false)
    spy.mockRestore()
  })

  test('keeps settledExpanded unchanged through a continuous hold sweeping 0↔1 without release', async () => {
    type Reaction = (
      current: { active: boolean; value: number },
      previous?: { active: boolean; value: number },
    ) => void
    let reaction: Reaction | undefined
    const spy = jest.spyOn(Reanimated, 'useAnimatedReaction').mockImplementation(((
      _prepare: unknown,
      react: Reaction,
    ) => {
      reaction = react
    }) as unknown as typeof Reanimated.useAnimatedReaction)
    const progress = makeMutable(0)
    const { result } = await renderHook(
      ({ expanded }: { expanded: boolean }) => useProgressAnimation(expanded, progress),
      { initialProps: { expanded: false } },
    )
    setExpandGestureActive(true)
    const sweep = [0, 0.5, 1, 0, 0.25, 1, 0, 1, 0]
    let previous = { active: true, value: 0 }
    for (const value of sweep) {
      progress.value = value
      const current = { active: true, value }
      await act(async () => {
        reaction?.(current, previous)
      })
      previous = current

      // No 0/1 crossing while the drag is held may commit a resting state.
      expect(result.current.settledExpanded).toBe(false)
      expect(result.current.settledExpandedSv.value).toBe(false)
    }
    spy.mockRestore()
  })

  test('skips a foreground settle commit while a drag owns the flight', async () => {
    mockedWithTiming.mockImplementation((toValue: number) => toValue)
    const progress = makeMutable(0)
    const { rerender, result } = await renderHook(
      ({ expanded }: { expanded: boolean }) => useProgressAnimation(expanded, progress),
      { initialProps: { expanded: false } },
    )

    await rerender({ expanded: true })
    setExpandGestureActive(true)
    await act(async () => {
      result.current.settleOnSnap()
    })

    expect(result.current.settledExpanded).toBe(false)
  })

  test('mirrors the reached rest on the UI thread before the JS settle commit runs', async () => {
    type Reaction = (
      current: { active: boolean; value: number },
      previous?: { active: boolean; value: number },
    ) => void
    let reaction: Reaction | undefined
    const spy = jest.spyOn(Reanimated, 'useAnimatedReaction').mockImplementation(((
      _prepare: unknown,
      react: Reaction,
    ) => {
      reaction = react
    }) as unknown as typeof Reanimated.useAnimatedReaction)
    const progress = makeMutable(0)
    const { result } = await renderHook(
      ({ expanded }: { expanded: boolean }) => useProgressAnimation(expanded, progress),
      { initialProps: { expanded: true } },
    )
    // The JS settle commit is queued behind the heavy React commit.
    setExpandGestureActive(true)

    await act(async () => {
      reaction?.({ active: false, value: 0 }, { active: false, value: 0.1 })
    })

    expect(result.current.settledExpandedSv.value).toBe(false)
    expect(result.current.settledExpanded).toBe(true)
    setExpandGestureActive(false)
    spy.mockRestore()
  })

  test('skips restarting a timing when the UI-thread settle reached the target with a stale JS progress read', async () => {
    type Reaction = (
      current: { active: boolean; value: number },
      previous?: { active: boolean; value: number },
    ) => void
    let reaction: Reaction | undefined
    const sharedSpy = stabilizeSharedValues()
    const spy = jest.spyOn(Reanimated, 'useAnimatedReaction').mockImplementation(((
      _prepare: unknown,
      react: Reaction,
    ) => {
      reaction = react
    }) as unknown as typeof Reanimated.useAnimatedReaction)
    const progress = makeMutable(1)
    const { rerender, result } = await renderHook(
      ({ expanded }: { expanded: boolean }) => useProgressAnimation(expanded, progress),
      { initialProps: { expanded: true } },
    )
    setExpandGestureActive(true)
    await act(async () => {
      reaction?.({ active: false, value: 0 }, { active: false, value: 0.1 })
    })
    expect(result.current.settledExpandedSv.value).toBe(false)
    setExpandGestureActive(false)

    // The UI settle finished on the UI thread, but the JS read still shows the drag pose.
    progress.value = 0.4
    mockedWithTiming.mockClear()
    await rerender({ expanded: false })

    expect(result.current.settledExpanded).toBe(false)
    expect(mockedWithTiming).not.toHaveBeenCalled()

    // The consumed rest marker does not leak into the next non-gesture flip.
    mockedWithTiming.mockClear()
    await rerender({ expanded: true })

    expect(mockedWithTiming).toHaveBeenCalledWith(
      1,
      { duration: EXPAND_DURATION_MS },
      expect.any(Function),
    )
    spy.mockRestore()
    sharedSpy.mockRestore()
  })
})
