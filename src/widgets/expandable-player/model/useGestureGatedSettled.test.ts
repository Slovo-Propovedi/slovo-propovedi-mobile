import { act, renderHook } from '@testing-library/react-native'
import * as Reanimated from 'react-native-reanimated'
import { setExpandGestureActive } from './expandGestureActivity'
import { useGestureGatedSettled } from './useGestureGatedSettled'

type Reaction = (current: boolean, previous?: boolean) => void

describe('useGestureGatedSettled', () => {
  beforeEach(() => {
    setExpandGestureActive(false)
  })

  afterEach(() => {
    setExpandGestureActive(false)
    jest.restoreAllMocks()
  })

  test('defers a changed settled value while a drag owns the flight and commits it after', async () => {
    let reaction: Reaction | undefined
    jest.spyOn(Reanimated, 'useAnimatedReaction').mockImplementation(((
      _prepare: unknown,
      react: Reaction,
    ) => {
      reaction = react
    }) as unknown as typeof Reanimated.useAnimatedReaction)

    const { rerender, result } = await renderHook(
      ({ settled }: { settled: boolean }) => useGestureGatedSettled(settled),
      { initialProps: { settled: false } },
    )

    expect(result.current).toBe(false)
    await act(async () => {
      setExpandGestureActive(true)
      reaction?.(true, false)
    })
    await rerender({ settled: true })
    // A bar morph settling mid-drag must not re-assert the resting styles.
    expect(result.current).toBe(false)

    await act(async () => {
      setExpandGestureActive(false)
      reaction?.(false, true)
    })
    expect(result.current).toBe(true)
  })

  test('commits a settled change immediately when no drag is active', async () => {
    const { rerender, result } = await renderHook(
      ({ settled }: { settled: boolean }) => useGestureGatedSettled(settled),
      { initialProps: { settled: false } },
    )

    await rerender({ settled: true })

    expect(result.current).toBe(true)
  })
})
