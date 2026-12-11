import { createCtx } from '@reatom/framework'
import { act } from '@testing-library/react-native'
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

const renderGesture = async () => {
  const progress = makeMutable(1)
  const close = jest.fn()
  await renderHookWithProviders(() =>
    useFullscreenPanGesture({ close, expanded: true, progress, screenHeight: SCREEN_HEIGHT }),
  )

  return { callbacks: __gestureMock.pan(), close, progress }
}

const renderGestureWithPlaylistOpen = async () => {
  const ctx = createCtx()
  showPlaylistAtom(ctx, true)
  const progress = makeMutable(1)
  const close = jest.fn()
  await renderHookWithProviders(
    () => useFullscreenPanGesture({ close, expanded: true, progress, screenHeight: SCREEN_HEIGHT }),
    { ctx },
  )

  return { callbacks: __gestureMock.pan(), close, progress }
}

describe('useFullscreenPanGesture', () => {
  beforeEach(() => {
    mockedWithTiming.mockClear()
    __gestureMock.reset()
  })

  test('settles a cancelled drag down to the pill when past the half point', async () => {
    const { callbacks, close, progress } = await renderGesture()

    callbacks.onStart?.({})
    callbacks.onUpdate?.({ translationY: DRAG_SPAN * 0.6 })
    callbacks.onFinalize?.({}, false)

    expect(progress.value).toBe(0)
    expect(mockedWithTiming).toHaveBeenLastCalledWith(0, { duration: COLLAPSE_DURATION_MS })
    // The atom flip belongs to the success path only: a cancel settles visually.
    expect(close).not.toHaveBeenCalled()
  })

  test('settles a cancelled drag back to the fullscreen sheet before the half point', async () => {
    const { callbacks, close, progress } = await renderGesture()

    callbacks.onStart?.({})
    callbacks.onUpdate?.({ translationY: DRAG_SPAN * 0.2 })
    callbacks.onFinalize?.({}, false)

    expect(progress.value).toBe(1)
    expect(mockedWithTiming).toHaveBeenLastCalledWith(1, { duration: EXPAND_DURATION_MS })
    expect(close).not.toHaveBeenCalled()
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
})

describe('useFullscreenPanGesture with the playlist open', () => {
  beforeEach(() => {
    mockedWithTiming.mockClear()
    __gestureMock.reset()
  })

  test('stays enabled on the surface outside the list', async () => {
    const { callbacks } = await renderGestureWithPlaylistOpen()

    expect(callbacks.enabled).toBe(true)
  })

  test('closes the list and keeps collapsing on a drag', async () => {
    const { callbacks, close, progress } = await renderGestureWithPlaylistOpen()

    await act(async () => {
      callbacks.onStart?.({})
    })
    callbacks.onUpdate?.({ translationY: DRAG_SPAN * 0.6 })
    callbacks.onEnd?.({ velocityY: 0 }, true)

    expect(progress.value).toBe(0)
    expect(close).toHaveBeenCalledTimes(1)
  })

  test('still snaps back to the fullscreen sheet on a short drag', async () => {
    const { callbacks, close, progress } = await renderGestureWithPlaylistOpen()

    await act(async () => {
      callbacks.onStart?.({})
    })
    callbacks.onUpdate?.({ translationY: DRAG_SPAN * 0.2 })
    callbacks.onEnd?.({ velocityY: 0 }, true)

    expect(progress.value).toBe(1)
    expect(close).not.toHaveBeenCalled()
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
