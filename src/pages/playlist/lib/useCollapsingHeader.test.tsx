import { createCtx } from '@reatom/framework'
import { act } from '@testing-library/react-native'
import { renderHookWithProviders } from 'shared/mocks'
import { playlistSearchQueryAtom } from '../model'
import { SEARCH_PILL_HEIGHT, SEARCH_PILL_REVEAL_THRESHOLD } from './searchPillStretch'
import { useCollapsingHeader } from './useCollapsingHeader'

const { __gestureMock } = jest.requireMock('react-native-gesture-handler') as {
  __gestureMock: {
    pan: () => Record<string, ((...args: unknown[]) => unknown) | undefined>
    reset: () => void
  }
}

const REFERENCE_SCREEN_HEIGHT = 900
const BASE_IMAGE_RATIO = 0.5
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
    withSpring: (toValue: unknown) => toValue,
    withTiming: (toValue: unknown) => toValue,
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

  test('yields partial content on a small pull without revealing', async () => {
    const { result } = await renderHookWithProviders(() => useCollapsingHeader())

    expect(result.current.isSearchVisible).toBe(false)

    await scrollTo(result.current.scrollHandler, -20)

    expect(result.current.contentPull.value).toBeGreaterThan(0)
    expect(result.current.contentPull.value).toBeLessThan(SEARCH_PILL_HEIGHT)
    expect(result.current.isSearchVisible).toBe(false)
  })

  test('reveals instantly and springs the content back at the threshold', async () => {
    const { result } = await renderHookWithProviders(() => useCollapsingHeader())

    await scrollTo(result.current.scrollHandler, -SEARCH_PILL_REVEAL_THRESHOLD)

    expect(result.current.isSearchVisible).toBe(true)
    expect(result.current.contentPull.value).toBe(0)
  })

  test('springs the content back out of view when released below the threshold', async () => {
    const { result } = await renderHookWithProviders(() => useCollapsingHeader())

    await scrollTo(result.current.scrollHandler, -20)
    expect(result.current.contentPull.value).toBeGreaterThan(0)

    await scrollTo(result.current.scrollHandler, 0)

    expect(result.current.contentPull.value).toBe(0)
    expect(result.current.isSearchVisible).toBe(false)
  })

  test('stays revealed after the overscroll settles back to the top', async () => {
    const { result } = await renderHookWithProviders(() => useCollapsingHeader())

    await scrollTo(result.current.scrollHandler, -SEARCH_PILL_REVEAL_THRESHOLD)
    await scrollTo(result.current.scrollHandler, 0)

    expect(result.current.isSearchVisible).toBe(true)
    expect(result.current.contentPull.value).toBe(0)
  })

  test('retracts when the empty-query list scrolls down', async () => {
    const { result } = await renderHookWithProviders(() => useCollapsingHeader())

    await scrollTo(result.current.scrollHandler, -SEARCH_PILL_REVEAL_THRESHOLD)
    expect(result.current.isSearchVisible).toBe(true)

    await scrollTo(result.current.scrollHandler, 40)

    expect(result.current.isSearchVisible).toBe(false)
    expect(result.current.contentPull.value).toBe(0)
  })

  test('stays pinned while the query is non-empty', async () => {
    const ctx = createCtx()
    const { result } = await renderHookWithProviders(() => useCollapsingHeader(), { ctx })

    await act(async () => {
      playlistSearchQueryAtom(ctx, 'вера')
    })

    await scrollTo(result.current.scrollHandler, -SEARCH_PILL_REVEAL_THRESHOLD)
    expect(result.current.isSearchVisible).toBe(true)

    await scrollTo(result.current.scrollHandler, 400)

    expect(result.current.isSearchVisible).toBe(true)
    expect(result.current.contentPull.value).toBe(0)
  })

  test('a fast-fling bounce-back keeps the revealed pill stable', async () => {
    const { result } = await renderHookWithProviders(() => useCollapsingHeader())

    // A fling into the overscroll reveals the pill.
    await scrollTo(result.current.scrollHandler, -SEARCH_PILL_REVEAL_THRESHOLD, -2000)
    expect(result.current.isSearchVisible).toBe(true)

    // The rubber band bounces back (positive velocity, still above the top):
    // it is a release, not a new pull, and must not collapse or re-stretch.
    await scrollTo(result.current.scrollHandler, -20, 900)
    expect(result.current.isSearchVisible).toBe(true)
    expect(result.current.contentPull.value).toBe(0)

    await scrollTo(result.current.scrollHandler, 0, 1400)
    expect(result.current.isSearchVisible).toBe(true)
    expect(result.current.contentPull.value).toBe(0)
  })

  test('momentum jitter around the list top never moves the content', async () => {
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
      expect(result.current.contentPull.value).toBe(0)
      expect(result.current.isSearchVisible).toBe(false)
    }
  })

  test('a bouncing partial yield never becomes visible or re-stretches', async () => {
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
    expect(result.current.contentPull.value).toBe(0)
  })

  test('jitter around the reveal threshold cannot alternate the state', async () => {
    const { result } = await renderHookWithProviders(() => useCollapsingHeader())

    // Below the threshold the jitter stays a partial yield, never a reveal.
    for (const y of [-46, -47.5, -46.2]) {
      await scrollTo(result.current.scrollHandler, y, -1000)
      expect(result.current.isSearchVisible).toBe(false)
    }

    await scrollTo(result.current.scrollHandler, -SEARCH_PILL_REVEAL_THRESHOLD, -1000)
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

  test('the pull gesture yields content without revealing below the threshold', async () => {
    const { result } = await renderHookWithProviders(() => useCollapsingHeader())

    await pullTo(20)

    expect(result.current.contentPull.value).toBeGreaterThan(0)
    expect(result.current.contentPull.value).toBeLessThan(SEARCH_PILL_HEIGHT)
    expect(result.current.isSearchVisible).toBe(false)
  })

  test('the pull gesture reveals instantly and springs the content at the threshold', async () => {
    const { result } = await renderHookWithProviders(() => useCollapsingHeader())

    await pullTo(SEARCH_PILL_REVEAL_THRESHOLD)

    expect(result.current.isSearchVisible).toBe(true)
    expect(result.current.contentPull.value).toBe(0)
  })

  test('releasing the pull below the threshold returns the content to rest', async () => {
    const { result } = await renderHookWithProviders(() => useCollapsingHeader())

    await pullTo(20)
    expect(result.current.contentPull.value).toBeGreaterThan(0)

    await releasePull()

    expect(result.current.contentPull.value).toBe(0)
    expect(result.current.isSearchVisible).toBe(false)
  })

  test('scroll events do not fight the active pull gesture', async () => {
    const { result } = await renderHookWithProviders(() => useCollapsingHeader())

    await pullTo(20)
    const duringPull = result.current.contentPull.value

    await scrollTo(result.current.scrollHandler, -40, -800)

    expect(result.current.contentPull.value).toBe(duringPull)
    expect(result.current.isSearchVisible).toBe(false)
  })
})
