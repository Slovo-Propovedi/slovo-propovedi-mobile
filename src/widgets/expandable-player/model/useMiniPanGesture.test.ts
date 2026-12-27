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

interface PanCallbacks {
  activeOffsetY?: number
  failOffsetY?: number
  onBegin?: (event: PanEvent) => void
  onEnd?: (event: PanEvent, success?: boolean) => void
  onFinalize?: (event: PanEvent, success?: boolean) => void
  onStart?: (event: PanEvent) => void
  onTouchesDown?: (event: { changedTouches: Array<{ absoluteY: number; id: number }> }) => void
  onUpdate?: (event: PanEvent) => void
}

interface PanEvent {
  absoluteY?: number
  translationY?: number
  velocityY?: number
}

const { __gestureMock } = jest.requireMock('react-native-gesture-handler') as {
  __gestureMock: {
    pan: () => PanCallbacks
    reset: () => void
  }
}

const TOUCH_START_Y = 400
const touchAt = (absoluteY: number, id = 1) => ({ absoluteY, id })

const beginTouch = (callbacks: PanCallbacks, absoluteY = TOUCH_START_Y) => {
  callbacks.onBegin?.({ absoluteY })
  callbacks.onTouchesDown?.({ changedTouches: [touchAt(absoluteY)] })
}

const updateAt = (callbacks: PanCallbacks, absoluteY: number, translationY = 0) => {
  callbacks.onUpdate?.({ absoluteY, translationY })
}

const mockedWithTiming = withTiming as jest.Mock

const dragDistance = () =>
  mockWindowHeight - getExpandedRestingBottom(TAB_BAR_HEIGHT, false, WIDE_BOTTOM_INSET)

const renderGesture = async () => {
  const progress = makeMutable(0)
  const onOpen = jest.fn()
  await renderHook(() =>
    useMiniPanGesture({
      isWideLayout: false,
      onOpen,
      progress,
      tabBarHeight: TAB_BAR_HEIGHT,
      wideBottomInset: WIDE_BOTTOM_INSET,
    }),
  )

  return { callbacks: __gestureMock.pan(), onOpen, progress }
}

describe('useMiniPanGesture', () => {
  beforeEach(() => {
    mockWindowHeight = 800
    mockedWithTiming.mockClear()
    __gestureMock.reset()
  })

  test('clamps a downward overshoot below the start point to zero progress', async () => {
    const { callbacks, progress } = await renderGesture()

    beginTouch(callbacks)
    updateAt(callbacks, TOUCH_START_Y + 40)

    expect(progress.value).toBe(0)
  })

  test('keeps a plain upward drag on the linear progress ramp', async () => {
    const { callbacks, progress } = await renderGesture()
    const halfDrag = -dragDistance() / 2

    beginTouch(callbacks)
    updateAt(callbacks, TOUCH_START_Y + halfDrag)

    expect(progress.value).toBeCloseTo(0.5, 5)
  })

  test('keeps dragging on the shared progress without touching JS before release', async () => {
    const { callbacks, onOpen, progress } = await renderGesture()

    beginTouch(callbacks)
    callbacks.onStart?.({})
    updateAt(callbacks, TOUCH_START_Y - dragDistance() * 0.1)
    updateAt(callbacks, TOUCH_START_Y - dragDistance() * 0.2)

    expect(progress.value).toBeCloseTo(0.2, 5)
    expect(onOpen).not.toHaveBeenCalled()
  })

  test('settles a cancelled drag back to the pill when below the snap threshold', async () => {
    const { callbacks, onOpen, progress } = await renderGesture()

    beginTouch(callbacks)
    updateAt(callbacks, TOUCH_START_Y - dragDistance() * 0.2)
    callbacks.onFinalize?.({}, false)

    expect(progress.value).toBe(0)
    expect(mockedWithTiming).toHaveBeenLastCalledWith(
      0,
      { duration: COLLAPSE_DURATION_MS },
      expect.any(Function),
    )
    expect(onOpen).not.toHaveBeenCalled()
  })

  test('settles a cancelled drag up to the expanded sheet above the snap threshold', async () => {
    const { callbacks, onOpen, progress } = await renderGesture()

    beginTouch(callbacks)
    updateAt(callbacks, TOUCH_START_Y - dragDistance() * (SNAP_THRESHOLD + 0.2))
    callbacks.onFinalize?.({}, false)

    expect(progress.value).toBe(1)
    expect(mockedWithTiming).toHaveBeenLastCalledWith(
      1,
      { duration: EXPAND_DURATION_MS },
      expect.any(Function),
    )
    // A cancel that lands on the fullscreen rest must flip the expanded atom
    // too, otherwise the fullscreen sheet stays logically collapsed.
    expect(onOpen).toHaveBeenCalledTimes(1)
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

    beginTouch(callbacks)
    updateAt(callbacks, TOUCH_START_Y - dragDistance() * 0.6)
    callbacks.onEnd?.({ velocityY: 0 }, true)
    callbacks.onFinalize?.({}, true)

    expect(progress.value).toBe(1)
    expect(mockedWithTiming).toHaveBeenCalledTimes(1)
    expect(onOpen).toHaveBeenCalledTimes(1)
  })

  test('a fast upward flick opens the player from a short drag', async () => {
    const { callbacks, onOpen, progress } = await renderGesture()

    beginTouch(callbacks)
    updateAt(callbacks, TOUCH_START_Y - dragDistance() * 0.1)
    callbacks.onEnd?.({ velocityY: -600 }, true)

    expect(progress.value).toBe(1)
    expect(onOpen).toHaveBeenCalledTimes(1)
  })

  test('uses a 5 dp upward activation travel and keeps the 5 dp downward fail guard', async () => {
    const { callbacks } = await renderGesture()

    expect(callbacks.activeOffsetY).toBe(-5)
    expect(callbacks.failOffsetY).toBe(5)
  })

  test('measures the drag from touch-down absoluteY, including the activation travel', async () => {
    const { callbacks, progress } = await renderGesture()

    beginTouch(callbacks)
    callbacks.onStart?.({})
    updateAt(callbacks, TOUCH_START_Y - dragDistance() * 0.2, -dragDistance() * 0.05)

    expect(progress.value).toBeCloseTo(0.2, 5)
  })

  test('keeps the first touch as the drag origin when a second finger touches down', async () => {
    const { callbacks, progress } = await renderGesture()

    beginTouch(callbacks, TOUCH_START_Y)
    callbacks.onTouchesDown?.({ changedTouches: [touchAt(700, 2)] })
    updateAt(callbacks, TOUCH_START_Y - dragDistance() * 0.3)

    expect(progress.value).toBeCloseTo(0.3, 5)
  })
})
