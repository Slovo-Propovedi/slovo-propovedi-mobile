import { renderHook } from '@testing-library/react-native'
import { makeMutable, withTiming } from 'react-native-reanimated'
import { getExpandedRestingBottom } from '../lib/getExpandedRestingBottom'
import { COLLAPSE_DURATION_MS, EXPAND_DURATION_MS } from './expandDurations'
import { useMiniPanGesture } from './useMiniPanGesture'

const TAB_BAR_HEIGHT = 98
const WIDE_BOTTOM_INSET = 24
const SNAP_THRESHOLD = 0.3

let mockWindowHeight = 800

jest.mock('react-native/Libraries/Utilities/Dimensions', () => ({
  __esModule: true,
  default: {
    addEventListener: jest.fn(),
    get: () => ({ height: mockWindowHeight, width: 400 }),
    removeEventListener: jest.fn(),
  },
}))

const { __gestureMock } = jest.requireMock('react-native-gesture-handler') as {
  __gestureMock: {
    pan: () => Record<string, ((...args: unknown[]) => unknown) | undefined>
    reset: () => void
  }
}

const mockedWithTiming = withTiming as jest.Mock

const dragDistance = () =>
  mockWindowHeight - getExpandedRestingBottom(TAB_BAR_HEIGHT, false, WIDE_BOTTOM_INSET)

const renderGesture = async () => {
  const progress = makeMutable(0)
  const onOpen = jest.fn()
  const onPreMount = jest.fn()
  const onPreMountEnd = jest.fn()
  await renderHook(() =>
    useMiniPanGesture({
      isWideLayout: false,
      onOpen,
      onPreMount,
      onPreMountEnd,
      progress,
      tabBarHeight: TAB_BAR_HEIGHT,
      wideBottomInset: WIDE_BOTTOM_INSET,
    }),
  )

  return { callbacks: __gestureMock.pan(), onOpen, onPreMount, onPreMountEnd, progress }
}

describe('useMiniPanGesture', () => {
  beforeEach(() => {
    mockWindowHeight = 800
    mockedWithTiming.mockClear()
    __gestureMock.reset()
  })

  test('clamps a downward overshoot below the start point to zero progress', async () => {
    const { callbacks, progress } = await renderGesture()

    callbacks.onUpdate?.({ translationY: 40 })

    expect(progress.value).toBe(0)
  })

  test('keeps a plain upward drag on the linear progress ramp', async () => {
    const { callbacks, progress } = await renderGesture()
    const halfDrag = -dragDistance() / 2

    callbacks.onUpdate?.({ translationY: halfDrag })

    expect(progress.value).toBeCloseTo(0.5, 5)
  })

  test('pre-mounts the fullscreen content on the first upward drag frame only', async () => {
    const { callbacks, onPreMount } = await renderGesture()

    callbacks.onStart?.({})
    callbacks.onUpdate?.({ translationY: -dragDistance() * 0.1 })
    callbacks.onUpdate?.({ translationY: -dragDistance() * 0.2 })

    expect(onPreMount).toHaveBeenCalledTimes(1)
  })

  test('does not pre-mount while the drag has not moved the sheet yet', async () => {
    const { callbacks, onPreMount } = await renderGesture()

    callbacks.onUpdate?.({ translationY: 30 })

    expect(onPreMount).not.toHaveBeenCalled()
  })

  test('ends the pre-mount when the drag settles back to the pill', async () => {
    const { callbacks, onPreMountEnd } = await renderGesture()

    callbacks.onStart?.({})
    callbacks.onUpdate?.({ translationY: -dragDistance() * 0.2 })
    callbacks.onFinalize?.({}, false)

    expect(onPreMountEnd).toHaveBeenCalledTimes(1)
  })

  test('keeps the pre-mount when the drag opens (the atom absorbs it)', async () => {
    const { callbacks, onPreMountEnd } = await renderGesture()

    callbacks.onStart?.({})
    callbacks.onUpdate?.({ translationY: -dragDistance() * 0.6 })
    callbacks.onEnd?.({ velocityY: 0 }, true)
    callbacks.onFinalize?.({}, true)

    expect(onPreMountEnd).not.toHaveBeenCalled()
  })

  test('pre-mounts again on the next drag after a cancelled one', async () => {
    const { callbacks, onPreMount } = await renderGesture()

    callbacks.onStart?.({})
    callbacks.onUpdate?.({ translationY: -dragDistance() * 0.1 })
    callbacks.onFinalize?.({}, false)
    callbacks.onStart?.({})
    callbacks.onUpdate?.({ translationY: -dragDistance() * 0.1 })

    expect(onPreMount).toHaveBeenCalledTimes(2)
  })

  test('settles a cancelled drag back to the pill when below the snap threshold', async () => {
    const { callbacks, onOpen, progress } = await renderGesture()

    callbacks.onUpdate?.({ translationY: -dragDistance() * 0.2 })
    callbacks.onFinalize?.({}, false)

    expect(progress.value).toBe(0)
    expect(mockedWithTiming).toHaveBeenLastCalledWith(0, { duration: COLLAPSE_DURATION_MS })
    expect(onOpen).not.toHaveBeenCalled()
  })

  test('settles a cancelled drag up to the expanded sheet above the snap threshold', async () => {
    const { callbacks, onOpen, progress } = await renderGesture()

    callbacks.onUpdate?.({ translationY: -dragDistance() * (SNAP_THRESHOLD + 0.2) })
    callbacks.onFinalize?.({}, false)

    expect(progress.value).toBe(1)
    expect(mockedWithTiming).toHaveBeenLastCalledWith(1, { duration: EXPAND_DURATION_MS })
    // The atom flip belongs to the success path only: a cancel settles visually.
    expect(onOpen).not.toHaveBeenCalled()
  })

  test('leaves progress untouched when a failed activation never dragged', async () => {
    const { callbacks, progress } = await renderGesture()
    progress.value = 1

    // A failed activation (activeOffsetY/failOffsetY) never runs onUpdate, so a
    // later finalize has nothing to settle.
    callbacks.onFinalize?.({}, false)

    expect(progress.value).toBe(1)
    expect(mockedWithTiming).not.toHaveBeenCalled()
  })

  test('settles once and opens the player on a successful drag', async () => {
    const { callbacks, onOpen, progress } = await renderGesture()

    callbacks.onUpdate?.({ translationY: -dragDistance() * 0.6 })
    callbacks.onEnd?.({ velocityY: 0 }, true)
    callbacks.onFinalize?.({}, true)

    expect(progress.value).toBe(1)
    expect(mockedWithTiming).toHaveBeenCalledTimes(1)
    expect(onOpen).toHaveBeenCalledTimes(1)
  })

  test('a fast upward flick opens the player from a short drag', async () => {
    const { callbacks, onOpen, progress } = await renderGesture()

    callbacks.onUpdate?.({ translationY: -dragDistance() * 0.1 })
    callbacks.onEnd?.({ velocityY: -600 }, true)

    expect(progress.value).toBe(1)
    expect(onOpen).toHaveBeenCalledTimes(1)
  })
})
