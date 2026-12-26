import { createCtx } from '@reatom/framework'
import { makeMutable, withTiming } from 'react-native-reanimated'
import { renderHookWithProviders } from 'shared/mocks/renderWithProviders'
import { COLLAPSE_DURATION_MS, EXPAND_DURATION_MS } from './expandDurations'
import { showPlaylistAtom } from './showPlaylistAtom'
import { showSoundSettingsAtom } from './showSoundSettingsAtom'
import { useFullscreenPanGesture } from './useFullscreenPanGesture'

const SCREEN_HEIGHT = 800
const DRAG_SPAN = SCREEN_HEIGHT - 100

const { __gestureMock } = jest.requireMock('react-native-gesture-handler') as {
  __gestureMock: {
    pan: () => Record<string, ((...args: unknown[]) => unknown) | undefined>
    reset: () => void
  }
}

const mockedWithTiming = withTiming as jest.Mock

const renderGesture = async ({ showPlaylist = false }: { showPlaylist?: boolean } = {}) => {
  const ctx = createCtx()
  showPlaylistAtom(ctx, showPlaylist)
  const progress = makeMutable(1)
  const close = jest.fn()
  await renderHookWithProviders(
    () => useFullscreenPanGesture({ close, expanded: true, progress, screenHeight: SCREEN_HEIGHT }),
    { ctx },
  )

  return { callbacks: __gestureMock.pan(), close, ctx, progress }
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
    const { callbacks, close, progress } = await renderGesture()

    callbacks.onStart?.({})
    callbacks.onUpdate?.({ translationY: DRAG_SPAN * 0.6 })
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
    const { callbacks, close, progress } = await renderGesture()

    callbacks.onStart?.({})
    callbacks.onUpdate?.({ translationY: DRAG_SPAN * 0.2 })
    callbacks.onFinalize?.({}, false)

    expect(progress.value).toBe(1)
    expect(mockedWithTiming).toHaveBeenLastCalledWith(
      1,
      { duration: EXPAND_DURATION_MS },
      expect.any(Function),
    )
    expect(close).not.toHaveBeenCalled()
  })

  test('clamps an upward drag to the fullscreen end', async () => {
    const { callbacks, progress } = await renderGesture()

    callbacks.onStart?.({})
    callbacks.onUpdate?.({ translationY: -DRAG_SPAN })
    callbacks.onEnd?.({ velocityY: 0 }, true)

    expect(progress.value).toBe(1)
  })

  test('measures a drag from the progress it started on', async () => {
    const { callbacks, progress } = await renderGesture()
    progress.value = 0.4

    callbacks.onStart?.({})
    callbacks.onUpdate?.({ translationY: -DRAG_SPAN * 0.1 })

    expect(progress.value).toBeCloseTo(0.5, 5)
  })

  test('collapses and closes on a fast downward swipe', async () => {
    const { callbacks, close, progress } = await renderGesture()

    callbacks.onStart?.({})
    callbacks.onUpdate?.({ translationY: DRAG_SPAN * 0.1 })
    callbacks.onEnd?.({ velocityY: 600 }, true)

    expect(progress.value).toBe(0)
    expect(close).toHaveBeenCalledTimes(1)
  })

  test('snaps back up on a slow drag that stays above the half point', async () => {
    const { callbacks, close, progress } = await renderGesture()

    callbacks.onStart?.({})
    callbacks.onUpdate?.({ translationY: DRAG_SPAN * 0.2 })
    callbacks.onEnd?.({ velocityY: 0 }, true)

    expect(progress.value).toBe(1)
    expect(close).not.toHaveBeenCalled()
  })

  test('does not settle twice when a successful end is followed by finalize', async () => {
    const { callbacks, progress } = await renderGesture()

    callbacks.onStart?.({})
    callbacks.onUpdate?.({ translationY: DRAG_SPAN * 0.7 })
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
          close: jest.fn(),
          expanded: true,
          progress: makeMutable(1),
          screenHeight: SCREEN_HEIGHT,
        }),
      { ctx },
    )

    expect(__gestureMock.pan().enabled).toBe(false)
  })
})
