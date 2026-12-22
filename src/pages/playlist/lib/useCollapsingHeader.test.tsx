import { createCtx } from '@reatom/framework'
import { act } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { installFakePointerMedia } from 'shared/lib/testing'
import { renderHookWithProviders } from 'shared/mocks'
import { playlistSearchFieldFocusedAtom, playlistSearchQueryAtom } from '../model'
import {
  getContentPullTranslation,
  SEARCH_PILL_HEIGHT,
  SEARCH_PILL_REVEAL_THRESHOLD,
  SEARCH_PILL_SETTLE_CONFIG,
} from './searchPillStretch'
import { useCollapsingHeader } from './useCollapsingHeader'

const { __gestureMock } = jest.requireMock('react-native-gesture-handler') as {
  __gestureMock: {
    pan: () => Record<string, ((...args: unknown[]) => unknown) | undefined>
    reset: () => void
  }
}

const MAX_IMAGE_HEIGHT = 600
const BASE_IMAGE_RATIO = 0.65
const RESERVE = 158
let mockWindowWidth = 400
let mockWindowHeight = 800
let mockInsets = { bottom: 0, left: 0, right: 0, top: 0 }
let mockNativeFrame: { height: number; width: number } | null = null
let mockFrameInsets: { bottom: number; left: number; right: number; top: number } | null = null

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ fontScale: 1, height: mockWindowHeight, width: mockWindowWidth }),
}))

jest.mock('shared/ui/layout', () => {
  const actual = jest.requireActual('shared/ui/layout')

  return {
    ...actual,
    useNativeFrameInsets: () => mockFrameInsets,
    useNativeWindowFrame: () => mockNativeFrame,
    useOrientationInsets: () => mockInsets,
  }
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
    withTiming: jest.fn((toValue: unknown) => toValue),
  }
})

const { withTiming: mockWithTiming } = jest.requireMock('react-native-reanimated') as {
  withTiming: jest.Mock
}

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

// The active drag is the only reveal input: crossing the completion threshold
// grows the pill shape from zero height and freezes the content pose.
const revealByDrag = async () => {
  await pullTo(SEARCH_PILL_REVEAL_THRESHOLD)
  await releasePull()
}

const renderHeader = (isListEmpty = false) =>
  renderHookWithProviders(() => useCollapsingHeader(RESERVE, isListEmpty))

describe('useCollapsingHeader', () => {
  beforeEach(() => {
    mockWindowWidth = 400
    mockWindowHeight = 800
    mockInsets = { bottom: 0, left: 0, right: 0, top: 0 }
    mockNativeFrame = null
    mockFrameInsets = null
  })

  test('a native rotation frame resizes the hero before the window dimensions flip', async () => {
    const { rerender, result } = await renderHookWithProviders(
      (_props: { revision: number }) => useCollapsingHeader(RESERVE, false),
      { initialProps: { revision: 0 } },
    )
    expect(result.current.headerImageHeight).toBe(800 * BASE_IMAGE_RATIO)

    // The trusted native event already carries the landscape frame while
    // useWindowDimensions still reports the portrait 400x800 window. Using the
    // stale height here would make the cover taller than the 400 dp landscape
    // viewport and hide the title and the list.
    mockNativeFrame = { height: 400, width: 800 }
    await act(async () => {
      rerender({ revision: 1 })
    })

    expect(result.current.headerImageHeight).toBe(400 * BASE_IMAGE_RATIO)
  })

  test('pairs the rotation viewport with the native frame orientation insets in one commit', async () => {
    mockWindowHeight = 800
    mockInsets = { bottom: 48, left: 0, right: 0, top: 24 }

    const { rerender, result } = await renderHookWithProviders(
      (_props: { revision: number }) => useCollapsingHeader(RESERVE, false),
      { initialProps: { revision: 0 } },
    )
    expect(result.current.headerImageHeight).toBe((800 - 24 - 48) * BASE_IMAGE_RATIO)

    // The trusted native event flips the frame AND the landscape slot in one
    // notification; useWindowDimensions and useOrientationInsets still carry the
    // portrait viewport and bars. Pairing them would shorten the new cover.
    mockNativeFrame = { height: 400, width: 800 }
    mockFrameInsets = { bottom: 0, left: 0, right: 0, top: 0 }
    await act(async () => {
      rerender({ revision: 1 })
    })
    const landscapeHeight = result.current.headerImageHeight
    expect(landscapeHeight).toBe(400 * BASE_IMAGE_RATIO)

    // Dimensions catch up: the viewport key is unchanged, so the opening value
    // is reused and the hero never re-settles on the catch-up commit.
    mockWindowWidth = 800
    mockWindowHeight = 400
    mockInsets = { bottom: 0, left: 0, right: 0, top: 0 }
    await act(async () => {
      rerender({ revision: 2 })
    })

    expect(result.current.headerImageHeight).toBe(landscapeHeight)
  })

  test('falls back to the window-dimension insets for an unvisited frame orientation', async () => {
    mockWindowHeight = 800
    mockInsets = { bottom: 48, left: 0, right: 0, top: 24 }
    mockNativeFrame = { height: 400, width: 800 }
    // The landscape slot has never been seen, so there is no paired source yet.
    mockFrameInsets = null

    const { result } = await renderHeader()

    expect(result.current.headerImageHeight).toBe((400 - 24 - 48) * BASE_IMAGE_RATIO)
  })

  test('a same-orientation native frame never overrides the window dimensions', async () => {
    const { rerender, result } = await renderHookWithProviders(
      (_props: { revision: number }) => useCollapsingHeader(RESERVE, false),
      { initialProps: { revision: 0 } },
    )
    expect(result.current.headerImageHeight).toBe(800 * BASE_IMAGE_RATIO)

    // An ordinary resize inside the same orientation: the live window size is
    // authoritative, so a divergent frame must not freeze a wrong height.
    mockNativeFrame = { height: 700, width: 300 }
    await act(async () => {
      rerender({ revision: 1 })
    })

    expect(result.current.headerImageHeight).toBe(800 * BASE_IMAGE_RATIO)
  })

  test('re-derives the header image height from the live window, not the launch one', async () => {
    const { rerender, result } = await renderHookWithProviders(
      (_props: { revision: number }) => useCollapsingHeader(RESERVE, false),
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

  test('a late bottom-inset delivery never shifts the cover of a mounted screen', async () => {
    mockWindowHeight = 800
    mockInsets = { bottom: 0, left: 0, right: 0, top: 24 }

    const { rerender, result } = await renderHookWithProviders(
      (_props: { revision: number }) => useCollapsingHeader(RESERVE, false),
      { initialProps: { revision: 0 } },
    )
    const openedHeight = result.current.headerImageHeight
    expect(openedHeight).toBe((800 - 24) * BASE_IMAGE_RATIO)

    // The system bar height lands ~0.5 s after the first paint; the opening
    // frame is the design authority and must not move.
    mockInsets = { bottom: 48, left: 0, right: 0, top: 24 }
    await act(async () => {
      rerender({ revision: 1 })
    })

    expect(result.current.headerImageHeight).toBe(openedHeight)
  })

  test('reuses the frozen cover height when a rotation returns to a visited size', async () => {
    mockWindowHeight = 800
    mockInsets = { bottom: 0, left: 0, right: 0, top: 24 }

    const { rerender, result } = await renderHookWithProviders(
      (_props: { revision: number }) => useCollapsingHeader(RESERVE, false),
      { initialProps: { revision: 0 } },
    )
    const portraitHeight = result.current.headerImageHeight

    // A rotation changes the window size and recomputes from the live insets.
    mockWindowHeight = 400
    mockInsets = { bottom: 48, left: 0, right: 0, top: 0 }
    await act(async () => {
      rerender({ revision: 1 })
    })
    expect(result.current.headerImageHeight).toBe((400 - 48) * BASE_IMAGE_RATIO)

    // Back to portrait: the size was visited, so its opening value holds even
    // though the live insets now report a different bottom edge.
    mockWindowHeight = 800
    mockInsets = { bottom: 48, left: 0, right: 0, top: 24 }
    await act(async () => {
      rerender({ revision: 2 })
    })

    expect(result.current.headerImageHeight).toBe(portraitHeight)
  })

  test('caps the cover height at the 600 dp ceiling', async () => {
    mockWindowHeight = 1200

    const { result } = await renderHeader()

    expect(result.current.headerImageHeight).toBe(MAX_IMAGE_HEIGHT)
  })

  test('uses 65% of the visible content area, excluding the system bars', async () => {
    mockWindowHeight = 800
    mockInsets = { bottom: 48, left: 0, right: 0, top: 24 }

    const { result } = await renderHeader()

    expect(result.current.headerImageHeight).toBe((800 - 24 - 48) * BASE_IMAGE_RATIO)
  })

  test('caps the visible-area estimate at the 600 dp cover ceiling', async () => {
    mockWindowHeight = 1200
    mockInsets = { bottom: 100, left: 0, right: 0, top: 100 }

    const { result } = await renderHeader()

    expect(result.current.headerImageHeight).toBe(MAX_IMAGE_HEIGHT)
  })

  test('keeps a sane finite hero height on a tv viewport', async () => {
    mockWindowWidth = 960
    mockWindowHeight = 540

    const { result } = await renderHeader()

    expect(result.current.headerImageHeight).toBe(540 * BASE_IMAGE_RATIO)
  })

  test('ignores an unresolved native frame and keeps the tv viewport height', async () => {
    mockWindowWidth = 960
    mockWindowHeight = 540
    mockNativeFrame = { height: Number.NaN, width: Number.NaN }

    const { result } = await renderHeader()

    expect(result.current.headerImageHeight).toBe(540 * BASE_IMAGE_RATIO)
  })

  test('treats unresolved insets as zero instead of poisoning the hero height', async () => {
    mockWindowWidth = 960
    mockWindowHeight = 540
    mockInsets = { bottom: 0, left: 0, right: 0, top: Number.NaN }

    const { result } = await renderHeader()

    expect(result.current.headerImageHeight).toBe(540 * BASE_IMAGE_RATIO)
  })

  test('an unresolved scroll offset never poisons the shared pull state', async () => {
    const { result } = await renderHeader()

    await scrollTo(result.current.scrollHandler, Number.NaN)

    expect(Number.isFinite(result.current.scrollY.value)).toBe(true)
    expect(Number.isFinite(result.current.contentPull.value)).toBe(true)
  })
})

describe('useCollapsingHeader non-touch pinning', () => {
  const originalWindow = globalThis.window

  const setPointerMedia = (desktop: boolean) => {
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: {
        matchMedia: (query: string) => ({
          matches: query === '(pointer: fine)' || query === '(hover: hover)' ? desktop : false,
        }),
      },
      writable: true,
    })
  }

  afterEach(() => {
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: originalWindow,
      writable: true,
    })
  })

  test('desktop web pins the search field open without a pull', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    setPointerMedia(true)
    try {
      const { result } = await renderHeader()

      expect(result.current.isSearchVisible).toBe(true)
      expect(result.current.revealHeight.value).toBe(SEARCH_PILL_HEIGHT)
    } finally {
      restorePlatform.restore()
    }
  })

  test('reveals and collapses the search field live in both directions', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    const media = installFakePointerMedia({ fine: true, hover: true })
    try {
      const { result } = await renderHeader()

      expect(result.current.isSearchVisible).toBe(true)
      expect(result.current.revealHeight.value).toBe(SEARCH_PILL_HEIGHT)

      await act(async () => {
        media.set({ fine: false, hover: false })
      })
      expect(result.current.isSearchVisible).toBe(false)
      expect(result.current.revealHeight.value).toBe(0)

      await act(async () => {
        media.set({ fine: true, hover: true })
      })
      expect(result.current.isSearchVisible).toBe(true)
      expect(result.current.revealHeight.value).toBe(SEARCH_PILL_HEIGHT)
    } finally {
      media.restore()
      restorePlatform.restore()
    }
  })

  test('a touch web browser keeps the pill collapsed', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    setPointerMedia(false)
    try {
      const { result } = await renderHeader()

      expect(result.current.isSearchVisible).toBe(false)
      expect(result.current.revealHeight.value).toBe(0)
    } finally {
      restorePlatform.restore()
    }
  })
})

describe('useCollapsingHeader search pill', () => {
  beforeEach(() => {
    __gestureMock.reset()
    mockWithTiming.mockClear()
    mockNativeFrame = null
    mockFrameInsets = null
  })

  test('a drag below the completion threshold shows nothing', async () => {
    const { result } = await renderHeader()

    for (const pull of [0, SEARCH_PILL_REVEAL_THRESHOLD / 2, SEARCH_PILL_REVEAL_THRESHOLD - 1]) {
      await pullTo(pull)
      expect(result.current.revealHeight.value).toBe(0)
      expect(result.current.isSearchVisible).toBe(false)
    }

    expect(mockWithTiming).not.toHaveBeenCalledWith(SEARCH_PILL_HEIGHT, SEARCH_PILL_SETTLE_CONFIG)
  })

  test('crossing the completion threshold grows the pill from zero to full', async () => {
    const { result } = await renderHeader()

    await pullTo(SEARCH_PILL_REVEAL_THRESHOLD - 1)
    expect(result.current.revealHeight.value).toBe(0)
    expect(mockWithTiming).not.toHaveBeenCalledWith(SEARCH_PILL_HEIGHT, SEARCH_PILL_SETTLE_CONFIG)

    await pullTo(SEARCH_PILL_REVEAL_THRESHOLD)

    const frozenPose = getContentPullTranslation(SEARCH_PILL_REVEAL_THRESHOLD, RESERVE)
    expect(frozenPose).toBeGreaterThan(0)
    expect(result.current.isSearchVisible).toBe(true)
    expect(result.current.revealHeight.value).toBe(SEARCH_PILL_HEIGHT)
    expect(result.current.contentPull.value).toBe(frozenPose)
    expect(mockWithTiming).toHaveBeenCalledWith(SEARCH_PILL_HEIGHT, SEARCH_PILL_SETTLE_CONFIG)
    expect(mockWithTiming).toHaveBeenCalledTimes(1)
  })

  test('an incomplete release reveals nothing and settles the content to rest', async () => {
    const { result } = await renderHeader()

    await pullTo(SEARCH_PILL_REVEAL_THRESHOLD - 1)
    expect(result.current.contentPull.value).toBeGreaterThan(0)

    await releasePull()

    expect(result.current.revealHeight.value).toBe(0)
    expect(result.current.contentPull.value).toBe(0)
    expect(result.current.isSearchVisible).toBe(false)
    expect(mockWithTiming).not.toHaveBeenCalledWith(SEARCH_PILL_HEIGHT, SEARCH_PILL_SETTLE_CONFIG)
    expect(mockWithTiming).toHaveBeenCalledWith(0, SEARCH_PILL_SETTLE_CONFIG)
  })

  test('stays revealed after the overscroll settles back to the top', async () => {
    const { result } = await renderHeader()

    await revealByDrag()
    await scrollTo(result.current.scrollHandler, 0)

    expect(result.current.isSearchVisible).toBe(true)
  })

  test('closing on an empty-query scroll-down hides the pill instantly', async () => {
    const { result } = await renderHeader()

    await revealByDrag()
    expect(result.current.isSearchVisible).toBe(true)
    expect(result.current.contentPull.value).toBeGreaterThan(0)

    mockWithTiming.mockClear()
    await scrollTo(result.current.scrollHandler, 40)

    expect(result.current.isSearchVisible).toBe(false)
    expect(result.current.revealHeight.value).toBe(0)
    expect(result.current.contentPull.value).toBe(0)
    // Only the content pull settles with a timing; the pill itself snaps to
    // zero height, so the field is gone on the very next frame.
    expect(mockWithTiming).toHaveBeenCalledTimes(1)
    expect(mockWithTiming).toHaveBeenCalledWith(0, SEARCH_PILL_SETTLE_CONFIG)
  })

  test('scrolling down dismisses the focused field even when the query pins the pill', async () => {
    const ctx = createCtx()
    const { result } = await renderHookWithProviders(() => useCollapsingHeader(RESERVE, false), {
      ctx,
    })

    await act(async () => {
      playlistSearchQueryAtom(ctx, 'вера')
      playlistSearchFieldFocusedAtom(ctx, true)
    })
    await revealByDrag()
    result.current.isSearchFieldFocused.value = true

    await scrollTo(result.current.scrollHandler, 400, 400)

    expect(result.current.isSearchFieldFocused.value).toBe(false)
    expect(ctx.get(playlistSearchFieldFocusedAtom)).toBe(false)
  })

  test('scrolling down dismisses the focused field on the empty-query collapse too', async () => {
    const ctx = createCtx()
    const { result } = await renderHookWithProviders(() => useCollapsingHeader(RESERVE, false), {
      ctx,
    })

    await revealByDrag()
    await act(async () => {
      playlistSearchFieldFocusedAtom(ctx, true)
    })
    result.current.isSearchFieldFocused.value = true

    await scrollTo(result.current.scrollHandler, 40, 400)

    expect(result.current.isSearchVisible).toBe(false)
    expect(result.current.isSearchFieldFocused.value).toBe(false)
    expect(ctx.get(playlistSearchFieldFocusedAtom)).toBe(false)
  })

  test('scrolling up keeps the focused field', async () => {
    const ctx = createCtx()
    const { result } = await renderHookWithProviders(() => useCollapsingHeader(RESERVE, false), {
      ctx,
    })

    await act(async () => {
      playlistSearchFieldFocusedAtom(ctx, true)
    })
    result.current.isSearchFieldFocused.value = true

    await scrollTo(result.current.scrollHandler, 400, -400)

    expect(result.current.isSearchFieldFocused.value).toBe(true)
    expect(ctx.get(playlistSearchFieldFocusedAtom)).toBe(true)
  })

  test('a pinned scroll keeps the revealed pill and the frozen hero pose', async () => {
    const ctx = createCtx()
    const { result } = await renderHookWithProviders(() => useCollapsingHeader(RESERVE, false), {
      ctx,
    })

    await act(async () => {
      playlistSearchQueryAtom(ctx, 'вера')
    })

    await revealByDrag()
    const frozenPose = result.current.contentPull.value
    expect(frozenPose).toBeGreaterThan(0)

    await scrollTo(result.current.scrollHandler, 400)

    expect(result.current.isSearchVisible).toBe(true)
    expect(result.current.contentPull.value).toBe(frozenPose)
  })

  test('clearing the query and scrolling down returns the hero to rest', async () => {
    const ctx = createCtx()
    const { result } = await renderHookWithProviders(() => useCollapsingHeader(RESERVE, false), {
      ctx,
    })

    await act(async () => {
      playlistSearchQueryAtom(ctx, 'вера')
    })
    await revealByDrag()
    expect(result.current.contentPull.value).toBeGreaterThan(0)

    await scrollTo(result.current.scrollHandler, 400)
    await act(async () => {
      playlistSearchQueryAtom(ctx, '')
    })
    await scrollTo(result.current.scrollHandler, 440)

    expect(result.current.isSearchVisible).toBe(false)
    expect(result.current.contentPull.value).toBe(0)
  })

  test('a fast-fling bounce-back keeps the revealed pill stable', async () => {
    const { result } = await renderHeader()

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
    const { result } = await renderHeader()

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

  test('a quick upward fling with no deliberate drag never unrolls or reveals', async () => {
    const { result } = await renderHeader()

    // Inertia only produces scroll events; no touch, hence no active pan. Even
    // a violent fling through the top must leave both the clip and the reveal
    // untouched.
    for (const [y, velocity] of [
      [-120, -3200],
      [-64, -2400],
      [-SEARCH_PILL_REVEAL_THRESHOLD, -1800],
      [0, -4000],
    ])
      await scrollTo(result.current.scrollHandler, y, velocity)

    expect(result.current.revealHeight.value).toBe(0)
    expect(result.current.isSearchVisible).toBe(false)
  })

  test('a bouncing partial pull never becomes visible', async () => {
    const { result } = await renderHeader()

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
    const { result } = await renderHeader()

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
    const { result } = await renderHeader()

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

    expect(result.current.revealHeight.value).toBe(0)
    expect(result.current.isSearchVisible).toBe(false)
  })

  test('scroll events do not fight the active pull gesture', async () => {
    const { result } = await renderHeader()

    await pullTo(20)
    await scrollTo(result.current.scrollHandler, -40, -800)

    expect(result.current.isSearchVisible).toBe(false)
    expect(result.current.revealHeight.value).toBe(0)
  })

  test('an empty playlist never stretches the content nor reveals the pill', async () => {
    const { result } = await renderHeader(true)

    await pullTo(SEARCH_PILL_REVEAL_THRESHOLD)
    await releasePull()

    expect(result.current.contentPull.value).toBe(0)
    expect(result.current.revealHeight.value).toBe(0)
    expect(result.current.isSearchVisible).toBe(false)
    expect(mockWithTiming).not.toHaveBeenCalled()
  })

  test('an open pill collapses immediately when the playlist empties', async () => {
    const { rerender, result } = await renderHookWithProviders(
      ({ isEmpty }: { isEmpty: boolean }) => useCollapsingHeader(RESERVE, isEmpty),
      { initialProps: { isEmpty: false } },
    )

    await revealByDrag()
    expect(result.current.isSearchVisible).toBe(true)
    expect(result.current.revealHeight.value).toBe(SEARCH_PILL_HEIGHT)

    await act(async () => {
      rerender({ isEmpty: true })
    })

    expect(result.current.isSearchVisible).toBe(false)
    expect(result.current.revealHeight.value).toBe(0)
    expect(result.current.contentPull.value).toBe(0)
  })
})

describe('useCollapsingHeader imperative search entry', () => {
  beforeEach(() => {
    __gestureMock.reset()
    mockWithTiming.mockClear()
    mockNativeFrame = null
    mockFrameInsets = null
  })

  test('opens the pill without the pull pose', async () => {
    const { result } = await renderHeader()

    await act(async () => {
      result.current.openSearch()
    })

    expect(result.current.isSearchVisible).toBe(true)
    expect(result.current.revealHeight.value).toBe(SEARCH_PILL_HEIGHT)
    // The keyboard entry shows the field where it rests: nothing is pulled.
    expect(result.current.contentPull.value).toBe(0)
    expect(mockWithTiming).toHaveBeenCalledWith(SEARCH_PILL_HEIGHT, SEARCH_PILL_SETTLE_CONFIG)
  })

  test('ignores an open on an empty playlist', async () => {
    const { result } = await renderHeader(true)

    await act(async () => {
      result.current.openSearch()
    })

    expect(result.current.isSearchVisible).toBe(false)
    expect(result.current.revealHeight.value).toBe(0)
    expect(mockWithTiming).not.toHaveBeenCalled()
  })

  test('an already revealed pill does not animate again', async () => {
    const { result } = await renderHeader()
    await act(async () => {
      result.current.openSearch()
    })
    mockWithTiming.mockClear()

    await act(async () => {
      result.current.openSearch()
    })

    expect(mockWithTiming).not.toHaveBeenCalled()
  })

  test('closes the revealed pill and settles the frozen content', async () => {
    const { result } = await renderHeader()
    await revealByDrag()
    expect(result.current.isSearchVisible).toBe(true)
    mockWithTiming.mockClear()

    await act(async () => {
      result.current.closeSearch()
    })

    expect(result.current.isSearchVisible).toBe(false)
    expect(result.current.revealHeight.value).toBe(0)
    expect(result.current.contentPull.value).toBe(0)
    // Only the content settles with a timing; the field itself snaps shut.
    expect(mockWithTiming).toHaveBeenCalledTimes(1)
    expect(mockWithTiming).toHaveBeenCalledWith(0, SEARCH_PILL_SETTLE_CONFIG)
  })

  test('a close while the pill is collapsed changes nothing', async () => {
    const { result } = await renderHeader()

    await act(async () => {
      result.current.closeSearch()
    })

    expect(result.current.isSearchVisible).toBe(false)
    expect(result.current.revealHeight.value).toBe(0)
    expect(mockWithTiming).not.toHaveBeenCalled()
  })

  // The shared close entry point behind Escape and hardware Back: closing the
  // pill abandons the search, so the query must not survive the close.
  test('closing the revealed pill resets the query', async () => {
    const ctx = createCtx()
    const { result } = await renderHookWithProviders(() => useCollapsingHeader(RESERVE, false), {
      ctx,
    })

    await act(async () => {
      playlistSearchQueryAtom(ctx, 'вера')
    })
    await act(async () => {
      result.current.openSearch()
    })
    expect(ctx.get(playlistSearchQueryAtom)).toBe('вера')

    await act(async () => {
      result.current.closeSearch()
    })

    expect(ctx.get(playlistSearchQueryAtom)).toBe('')
  })

  test('a close while the pill is collapsed keeps the query', async () => {
    const ctx = createCtx()
    const { result } = await renderHookWithProviders(() => useCollapsingHeader(RESERVE, false), {
      ctx,
    })

    await act(async () => {
      playlistSearchQueryAtom(ctx, 'вера')
    })

    await act(async () => {
      result.current.closeSearch()
    })

    expect(ctx.get(playlistSearchQueryAtom)).toBe('вера')
  })
})

describe('useCollapsingHeader permanent search field (non-touch)', () => {
  let restorePlatform: (() => void) | undefined
  let isTvSpy: jest.SpyInstance

  beforeEach(() => {
    __gestureMock.reset()
    mockWithTiming.mockClear()
    mockNativeFrame = null
    mockFrameInsets = null
    isTvSpy = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(false)
  })

  afterEach(() => {
    restorePlatform?.()
    restorePlatform = undefined
    isTvSpy.mockRestore()
  })

  test('starts visible and fully revealed on desktop web', async () => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web').restore
    const { result } = await renderHeader()

    expect(result.current.isSearchVisible).toBe(true)
    expect(result.current.revealHeight.value).toBe(SEARCH_PILL_HEIGHT)
    expect(result.current.contentPull.value).toBe(0)
  })

  test('starts visible and fully revealed on TV', async () => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'android').restore
    isTvSpy.mockReturnValue(true)
    const { result } = await renderHeader()

    expect(result.current.isSearchVisible).toBe(true)
    expect(result.current.revealHeight.value).toBe(SEARCH_PILL_HEIGHT)
  })

  test('stays visible when scrolling down on desktop web', async () => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web').restore
    const { result } = await renderHeader()

    await scrollTo(result.current.scrollHandler, 400, 400)

    expect(result.current.isSearchVisible).toBe(true)
    expect(result.current.revealHeight.value).toBe(SEARCH_PILL_HEIGHT)
  })

  test('clearing via close keeps the field visible and revealed', async () => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web').restore
    const ctx = createCtx()
    const { result } = await renderHookWithProviders(() => useCollapsingHeader(RESERVE, false), {
      ctx,
    })
    await act(async () => {
      playlistSearchQueryAtom(ctx, 'вера')
    })

    await act(async () => {
      result.current.closeSearch()
    })

    expect(ctx.get(playlistSearchQueryAtom)).toBe('')
    expect(result.current.isSearchVisible).toBe(true)
    expect(result.current.revealHeight.value).toBe(SEARCH_PILL_HEIGHT)
  })

  test('stays collapsed on a touch Android phone', async () => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'android').restore
    const { result } = await renderHeader()

    expect(result.current.isSearchVisible).toBe(false)
    expect(result.current.revealHeight.value).toBe(0)
  })

  test('hides on an empty playlist on desktop web', async () => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web').restore
    const { result } = await renderHeader(true)

    expect(result.current.isSearchVisible).toBe(false)
    expect(result.current.revealHeight.value).toBe(0)
  })
})
