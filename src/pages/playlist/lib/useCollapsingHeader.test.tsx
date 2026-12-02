import { createCtx } from '@reatom/framework'
import { act } from '@testing-library/react-native'
import { renderHookWithProviders } from 'shared/mocks'
import { playlistSearchQueryAtom } from '../model'
import { SEARCH_PILL_REVEAL_DELAY_MS, SEARCH_PILL_REVEAL_THRESHOLD } from './searchPillStretch'
import { useCollapsingHeader } from './useCollapsingHeader'

const { __gestureMock } = jest.requireMock('react-native-gesture-handler') as {
  __gestureMock: {
    pan: () => Record<string, ((...args: unknown[]) => unknown) | undefined>
    reset: () => void
  }
}

const REFERENCE_SCREEN_HEIGHT = 900
const BASE_IMAGE_RATIO = 0.5
const TOP_OFFSET_ABOVE_BAND = 40
let mockWindowHeight = 800
let mockInsets = { bottom: 0, left: 0, right: 0, top: 0 }

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ fontScale: 1, height: mockWindowHeight, width: 400 }),
}))

jest.mock('shared/ui/layout', () => {
  const actual = jest.requireActual('shared/ui/layout')

  return { ...actual, useOrientationInsets: () => mockInsets }
})

jest.mock('features/sermon-search/@x/suspension', () => ({
  useIsBarCollapseSuspended: () => false,
}))

// The shared-value factory must survive re-renders: the worklet mirror is read
// on the next scroll event, and Reanimated keeps one stable object per hook.
jest.mock('react-native-reanimated', () => {
  const React = jest.requireActual('react')
  const { FlatList, View } = jest.requireActual('react-native')
  const createAnimatedComponent = (Component: unknown) => Component

  return {
    __esModule: true,
    createAnimatedComponent,
    default: { createAnimatedComponent, FlatList, View },
    makeMutable: (init: unknown) => ({ value: init }),
    useAnimatedScrollHandler: (handler: { onScroll: unknown }) => handler.onScroll,
    useSharedValue: (init: unknown) => {
      const ref = React.useRef(null)
      if (ref.current === null) ref.current = { value: init }

      return ref.current
    },
  }
})

type ScrollHandler = (event: {
  contentOffset: { y: number }
  velocity?: { x: number; y: number }
}) => void

const scrollTo = async (
  handler: ReturnType<typeof useCollapsingHeader>['scrollHandler'],
  y: number,
  velocityY?: number,
) => {
  await act(async () => {
    ;(handler as unknown as ScrollHandler)({
      contentOffset: { y },
      ...(velocityY === undefined ? {} : { velocity: { x: 0, y: velocityY } }),
    })
  })
}

const gestureCallbacks = () => __gestureMock.pan()

const pullTo = async (translationY: number) => {
  await act(async () => {
    gestureCallbacks().onStart?.({})
    gestureCallbacks().onUpdate?.({ translationY })
  })
}

const releasePull = async () => {
  await act(async () => {
    gestureCallbacks().onFinalize?.({}, true)
  })
}

const waitForRevealDelay = async () => {
  await act(async () => {
    await new Promise(resolve => setTimeout(resolve, SEARCH_PILL_REVEAL_DELAY_MS + 30))
  })
}

// The pill is revealed by the active drag only: pull past the threshold,
// release, then let the fixed pause land the visible flip.
const revealByDrag = async () => {
  await pullTo(SEARCH_PILL_REVEAL_THRESHOLD)
  await releasePull()
  await waitForRevealDelay()
}

describe('useCollapsingHeader', () => {
  beforeEach(() => {
    mockWindowHeight = 800
    mockInsets = { bottom: 0, left: 0, right: 0, top: 0 }
  })

  test('re-derives the header image height from the live window, not the launch one', async () => {
    const { rerender, result } = await renderHookWithProviders(
      (_props: { revision: number }) => useCollapsingHeader(),
      { initialProps: { revision: 0 } },
    )

    expect(result.current.headerImageHeight).toBe(800 * BASE_IMAGE_RATIO)

    // A rotation lands in landscape: the image must shrink with the viewport
    // instead of keeping the portrait height captured at module load.
    mockWindowHeight = 400
    await act(async () => {
      rerender({ revision: 1 })
    })

    expect(result.current.headerImageHeight).toBe(400 * BASE_IMAGE_RATIO)
  })

  test('caps the cover height at half of the reference screen', async () => {
    mockWindowHeight = 1200

    const { result } = await renderHookWithProviders(() => useCollapsingHeader())

    expect(result.current.headerImageHeight).toBe(REFERENCE_SCREEN_HEIGHT * BASE_IMAGE_RATIO)
  })

  test('uses half of the visible content area, excluding the system bars', async () => {
    mockWindowHeight = 800
    mockInsets = { bottom: 48, left: 0, right: 0, top: 24 }

    const { result } = await renderHookWithProviders(() => useCollapsingHeader())

    expect(result.current.headerImageHeight).toBe((800 - 24 - 48) * BASE_IMAGE_RATIO)
  })

  test('caps the visible-area estimate at the 450 dp cover ceiling', async () => {
    mockWindowHeight = 1200
    mockInsets = { bottom: 100, left: 0, right: 0, top: 100 }

    const { result } = await renderHookWithProviders(() => useCollapsingHeader())

    expect(result.current.headerImageHeight).toBe(REFERENCE_SCREEN_HEIGHT * BASE_IMAGE_RATIO)
  })
})

describe('useCollapsingHeader search pill', () => {
  beforeEach(() => {
    __gestureMock.reset()
  })

  test('a drag below the threshold reveals nothing', async () => {
    const { result } = await renderHookWithProviders(() => useCollapsingHeader())

    await pullTo(20)
    await releasePull()

    expect(result.current.isSearchVisible).toBe(false)
  })

  test('the active drag threshold schedules the reveal after the delay', async () => {
    const { result } = await renderHookWithProviders(() => useCollapsingHeader())

    await pullTo(SEARCH_PILL_REVEAL_THRESHOLD)

    expect(result.current.isSearchVisible).toBe(false)

    await waitForRevealDelay()

    expect(result.current.isSearchVisible).toBe(true)
  })

  test('a genuine scroll-down during the delay cancels the reveal', async () => {
    const { result } = await renderHookWithProviders(() => useCollapsingHeader())

    await pullTo(SEARCH_PILL_REVEAL_THRESHOLD)
    await releasePull()
    await scrollTo(result.current.scrollHandler, TOP_OFFSET_ABOVE_BAND, 800)

    await waitForRevealDelay()

    expect(result.current.isSearchVisible).toBe(false)
  })

  test('a repeated pull during the delay cannot stack reveal timers', async () => {
    const setTimeoutSpy = jest.spyOn(globalThis, 'setTimeout')
    await renderHookWithProviders(() => useCollapsingHeader())

    await pullTo(SEARCH_PILL_REVEAL_THRESHOLD)
    await releasePull()
    await pullTo(SEARCH_PILL_REVEAL_THRESHOLD + 10)

    const revealTimers = setTimeoutSpy.mock.calls.filter(
      ([, delay]) => delay === SEARCH_PILL_REVEAL_DELAY_MS,
    )
    expect(revealTimers).toHaveLength(1)

    setTimeoutSpy.mockRestore()
  })

  test('releasing the pull below the threshold leaves the pill hidden', async () => {
    const { result } = await renderHookWithProviders(() => useCollapsingHeader())

    await pullTo(20)
    await releasePull()

    expect(result.current.isSearchVisible).toBe(false)
  })

  test('stays revealed after the overscroll settles back to the top', async () => {
    const { result } = await renderHookWithProviders(() => useCollapsingHeader())

    await revealByDrag()
    await scrollTo(result.current.scrollHandler, 0)

    expect(result.current.isSearchVisible).toBe(true)
  })

  test('retracts when the empty-query list scrolls down', async () => {
    const { result } = await renderHookWithProviders(() => useCollapsingHeader())

    await revealByDrag()
    expect(result.current.isSearchVisible).toBe(true)

    await scrollTo(result.current.scrollHandler, 40)

    expect(result.current.isSearchVisible).toBe(false)
  })

  test('stays revealed while the query is non-empty', async () => {
    const ctx = createCtx()
    const { result } = await renderHookWithProviders(() => useCollapsingHeader(), { ctx })

    await act(async () => {
      playlistSearchQueryAtom(ctx, 'вера')
    })

    await revealByDrag()
    await scrollTo(result.current.scrollHandler, 400)

    expect(result.current.isSearchVisible).toBe(true)
  })

  test('a fast-fling bounce-back keeps the revealed pill stable', async () => {
    const { result } = await renderHookWithProviders(() => useCollapsingHeader())

    await revealByDrag()
    expect(result.current.isSearchVisible).toBe(true)

    // The rubber band bounces back (positive velocity, still above the top):
    // it is a release, not a new pull, and must not collapse the pill.
    await scrollTo(result.current.scrollHandler, -20, 900)
    expect(result.current.isSearchVisible).toBe(true)

    await scrollTo(result.current.scrollHandler, 0, 1400)
    expect(result.current.isSearchVisible).toBe(true)
  })

  test('momentum jitter around the list top never reveals the pill', async () => {
    const { result } = await renderHookWithProviders(() => useCollapsingHeader())

    // Android reports a few px of negative offset while the edge effect
    // settles; the old path turned that into a visible status-bar sliver.
    for (const [y, velocity] of [
      [-6, -1],
      [-1.5, 0],
      [-3, -200],
      [-6.2, 400],
    ]) {
      await scrollTo(result.current.scrollHandler, y, velocity)
      expect(result.current.isSearchVisible).toBe(false)
    }
  })

  test('a bouncing partial pull never becomes visible', async () => {
    const { result } = await renderHookWithProviders(() => useCollapsingHeader())

    await scrollTo(result.current.scrollHandler, -30, -1500)
    expect(result.current.isSearchVisible).toBe(false)

    const visibleStates: boolean[] = []
    for (const [y, velocity] of [
      [-12, 600],
      [-4, 300],
      [-9, 500],
    ]) {
      await scrollTo(result.current.scrollHandler, y, velocity)
      visibleStates.push(result.current.isSearchVisible)
    }

    expect(visibleStates).toEqual([false, false, false])
  })

  test('jitter around the reveal threshold cannot alternate the state', async () => {
    const { result } = await renderHookWithProviders(() => useCollapsingHeader())

    // Below the threshold the jitter never schedules a reveal.
    for (const y of [-46, -47.5, -46.2]) {
      await scrollTo(result.current.scrollHandler, y, -1000)
      expect(result.current.isSearchVisible).toBe(false)
    }

    await revealByDrag()
    expect(result.current.isSearchVisible).toBe(true)

    // Once revealed, a boundary bounce in either direction must not hide it.
    for (const [y, velocity] of [
      [-47, 400],
      [-49, -400],
      [-48, 300],
      [-47.5, 200],
    ]) {
      await scrollTo(result.current.scrollHandler, y, velocity)
      expect(result.current.isSearchVisible).toBe(true)
    }
  })

  test('momentum after a below-threshold release never reveals the pill', async () => {
    const setTimeoutSpy = jest.spyOn(globalThis, 'setTimeout')
    const { result } = await renderHookWithProviders(() => useCollapsingHeader())

    // The drag never reached the threshold and the finger is already up.
    await pullTo(20)
    await releasePull()

    // Residual momentum rubs the rubber band through the overscroll, even
    // past the reveal threshold; the scroll path must not accumulate it.
    for (const [y, velocity] of [
      [-SEARCH_PILL_REVEAL_THRESHOLD / 2, -600],
      [-SEARCH_PILL_REVEAL_THRESHOLD, -1200],
      [-SEARCH_PILL_REVEAL_THRESHOLD * 1.5, -2000],
    ])
      await scrollTo(result.current.scrollHandler, y, velocity)

    await waitForRevealDelay()

    const revealTimers = setTimeoutSpy.mock.calls.filter(
      ([, delay]) => delay === SEARCH_PILL_REVEAL_DELAY_MS,
    )
    expect(revealTimers).toHaveLength(0)
    expect(result.current.isSearchVisible).toBe(false)

    setTimeoutSpy.mockRestore()
  })

  test('scroll events do not fight the active pull gesture', async () => {
    const { result } = await renderHookWithProviders(() => useCollapsingHeader())

    await pullTo(20)
    await scrollTo(result.current.scrollHandler, -40, -800)

    expect(result.current.isSearchVisible).toBe(false)
  })
})
