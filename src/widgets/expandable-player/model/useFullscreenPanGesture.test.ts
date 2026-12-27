import { createCtx } from '@reatom/framework'
import { makeMutable, withTiming } from 'react-native-reanimated'
import { renderHookWithProviders } from 'shared/mocks/renderWithProviders'
import {
  type ContainerTransformChannels,
  getContainerTransformStyle,
} from '../lib/getContainerTransformStyle'
import { COLLAPSE_DURATION_MS, EXPAND_DURATION_MS } from './expandDurations'
import { showPlaylistAtom } from './showPlaylistAtom'
import { showSoundSettingsAtom } from './showSoundSettingsAtom'
import { useFullscreenPanGesture } from './useFullscreenPanGesture'

const SCREEN_HEIGHT = 800
const SCREEN_WIDTH = 400
const TAB_BAR_HEIGHT = 98

const makeChannels = (
  overrides: Partial<{
    fullScreenHeight: number
    tabBarHeight: number
  }> = {},
): ContainerTransformChannels => ({
  barProgress: makeMutable(0),
  contentWidthShared: makeMutable(SCREEN_WIDTH),
  forceWide: false,
  fullScreenHeightShared: makeMutable(overrides.fullScreenHeight ?? SCREEN_HEIGHT),
  screenWidthShared: makeMutable(SCREEN_WIDTH),
  tabBarHeightShared: makeMutable(overrides.tabBarHeight ?? TAB_BAR_HEIGHT),
  wideBottomInsetShared: makeMutable(12),
})

// The collapse drag travels exactly the sheet-top distance from the fullscreen
// top (0) to the resting pill top — the same rest rect the container transform
// maps progress onto.
const collapseTravel = (channels: ContainerTransformChannels): number =>
  getContainerTransformStyle(0, channels)[1].translateY

const { __gestureMock } = jest.requireMock('react-native-gesture-handler') as {
  __gestureMock: {
    pan: () => Record<string, ((...args: unknown[]) => unknown) | undefined>
    reset: () => void
  }
}

const mockedWithTiming = withTiming as jest.Mock

const renderGesture = async ({
  channels = makeChannels(),
  showPlaylist = false,
}: {
  channels?: ContainerTransformChannels
  showPlaylist?: boolean
} = {}) => {
  const ctx = createCtx()
  showPlaylistAtom(ctx, showPlaylist)
  const progress = makeMutable(1)
  const close = jest.fn()
  await renderHookWithProviders(
    () => useFullscreenPanGesture({ channels, close, expanded: true, progress }),
    { ctx },
  )

  return { callbacks: __gestureMock.pan(), channels, close, ctx, progress }
}

describe('useFullscreenPanGesture', () => {
  beforeEach(() => {
    mockedWithTiming.mockClear()
    __gestureMock.reset()
  })

  test('stays enabled on the cover view', async () => {
    const { callbacks } = await renderGesture()

    expect(callbacks.enabled).toBe(true)
  })

  test('is disabled while the queue is open so swipe-down no longer closes it', async () => {
    const { callbacks, ctx } = await renderGesture({ showPlaylist: true })

    expect(callbacks.enabled).toBe(false)
    expect(ctx.get(showPlaylistAtom)).toBe(true)
  })

  test('settles a cancelled drag down to the pill when past the half point', async () => {
    const { callbacks, channels, close, progress } = await renderGesture()
    const travel = collapseTravel(channels)

    callbacks.onStart?.({})
    callbacks.onUpdate?.({ translationY: travel * 0.6 })
    callbacks.onFinalize?.({}, false)

    expect(progress.value).toBe(0)
    expect(mockedWithTiming).toHaveBeenLastCalledWith(
      0,
      { duration: COLLAPSE_DURATION_MS },
      expect.any(Function),
    )
    // A cancel that lands on the collapsed rest must flip the expanded atom
    // too, otherwise the sheet stays logically expanded at progress 0.
    expect(close).toHaveBeenCalledTimes(1)
  })

  test('settles a cancelled drag back to the fullscreen sheet before the half point', async () => {
    const { callbacks, channels, close, progress } = await renderGesture()
    const travel = collapseTravel(channels)

    callbacks.onStart?.({})
    callbacks.onUpdate?.({ translationY: travel * 0.2 })
    callbacks.onFinalize?.({}, false)

    expect(progress.value).toBe(1)
    expect(mockedWithTiming).toHaveBeenLastCalledWith(
      1,
      { duration: EXPAND_DURATION_MS },
      expect.any(Function),
    )
    expect(close).not.toHaveBeenCalled()
  })

  test('follows the finger one-to-one to the pill top instead of the window span', async () => {
    const { callbacks, channels, progress } = await renderGesture()
    const travel = collapseTravel(channels)

    callbacks.onStart?.({})
    callbacks.onUpdate?.({ translationY: travel / 2 })

    expect(progress.value).toBeCloseTo(0.5, 5)
    expect(getContainerTransformStyle(progress.value, channels)[1].translateY).toBeCloseTo(
      travel / 2,
      5,
    )

    callbacks.onUpdate?.({ translationY: travel })

    expect(progress.value).toBe(0)
    expect(getContainerTransformStyle(progress.value, channels)[1].translateY).toBeCloseTo(
      travel,
      5,
    )
  })

  test('derives the collapse travel from the current chrome, not a fixed window offset', async () => {
    const { callbacks, channels, progress } = await renderGesture({
      channels: makeChannels({ tabBarHeight: 132 }),
    })
    const travel = collapseTravel(channels)

    callbacks.onStart?.({})
    callbacks.onUpdate?.({ translationY: travel })

    expect(progress.value).toBe(0)
  })

  test('clamps an upward drag to the fullscreen end', async () => {
    const { callbacks, channels, progress } = await renderGesture()

    callbacks.onStart?.({})
    callbacks.onUpdate?.({ translationY: -collapseTravel(channels) })
    callbacks.onEnd?.({ velocityY: 0 }, true)

    expect(progress.value).toBe(1)
  })

  test('measures a drag from the progress it started on', async () => {
    const { callbacks, channels, progress } = await renderGesture()
    progress.value = 0.4

    callbacks.onStart?.({})
    callbacks.onUpdate?.({ translationY: -collapseTravel(channels) * 0.1 })

    expect(progress.value).toBeCloseTo(0.5, 5)
  })

  test('collapses and closes on a fast downward swipe', async () => {
    const { callbacks, channels, close, progress } = await renderGesture()

    callbacks.onStart?.({})
    callbacks.onUpdate?.({ translationY: collapseTravel(channels) * 0.1 })
    callbacks.onEnd?.({ velocityY: 600 }, true)

    expect(progress.value).toBe(0)
    expect(close).toHaveBeenCalledTimes(1)
  })

  test('snaps back up on a slow drag that stays above the half point', async () => {
    const { callbacks, channels, close, progress } = await renderGesture()

    callbacks.onStart?.({})
    callbacks.onUpdate?.({ translationY: collapseTravel(channels) * 0.2 })
    callbacks.onEnd?.({ velocityY: 0 }, true)

    expect(progress.value).toBe(1)
    expect(close).not.toHaveBeenCalled()
  })

  test('does not settle twice when a successful end is followed by finalize', async () => {
    const { callbacks, channels, progress } = await renderGesture()

    callbacks.onStart?.({})
    callbacks.onUpdate?.({ translationY: collapseTravel(channels) * 0.7 })
    callbacks.onEnd?.({ velocityY: 0 }, true)
    callbacks.onFinalize?.({}, true)

    expect(progress.value).toBe(0)
    expect(mockedWithTiming).toHaveBeenCalledTimes(1)
  })

  test('stays disabled while the sound settings sheet is open', async () => {
    const ctx = createCtx()
    showSoundSettingsAtom(ctx, true)
    await renderHookWithProviders(
      () =>
        useFullscreenPanGesture({
          channels: makeChannels(),
          close: jest.fn(),
          expanded: true,
          progress: makeMutable(1),
        }),
      { ctx },
    )

    expect(__gestureMock.pan().enabled).toBe(false)
  })
})
