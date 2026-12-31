import { type SharedValue, withSpring } from 'react-native-reanimated'
import { createMenuPanGesture } from './createMenuPanGesture'

const { __gestureMock } = jest.requireMock('react-native-gesture-handler') as {
  __gestureMock: {
    pan: () => Record<string, ((...args: unknown[]) => unknown) | undefined>
    reset: () => void
  }
}

const shared = (value: number) => ({ value }) as SharedValue<number>

const createGesture = (canDrag: boolean) => {
  const dragStart = shared(0)
  const dragY = shared(0)
  const jellyScaleX = shared(1)
  const jellyScaleY = shared(1)
  const jellyRadius = shared(22)

  const gesture = createMenuPanGesture({
    baseRadius: 22,
    canDrag,
    downLimit: 200,
    dragStart,
    dragY,
    jellyRadius,
    jellyScaleX,
    jellyScaleY,
    upLimit: 20,
  })

  return { dragStart, dragY, gesture, jellyRadius, jellyScaleX, jellyScaleY }
}

describe('createMenuPanGesture', () => {
  beforeEach(() => {
    __gestureMock.reset()
    jest.clearAllMocks()
  })

  test('disables the pan when the menu cannot be dragged', () => {
    createGesture(false)

    expect(__gestureMock.pan().enabled).toBe(false)
  })

  test('activates only on predominantly-vertical drags', () => {
    createGesture(true)
    const pan = __gestureMock.pan()

    expect(pan.activeOffsetY).toEqual([-15, 15])
    expect(pan.failOffsetX).toEqual([-15, 15])
  })

  test('follows the finger within the free space toward that edge', () => {
    const { dragY, jellyRadius, jellyScaleX, jellyScaleY } = createGesture(true)
    const pan = __gestureMock.pan()

    pan.onStart?.({})
    pan.onChange?.({ translationY: 80 })

    expect(dragY.value).toBe(80)
    expect(jellyScaleX.value).toBe(1)
    expect(jellyScaleY.value).toBe(1)
    expect(jellyRadius.value).toBe(22)
  })

  test('rubber-bands past the top edge and squashes the menu', () => {
    const { dragY, jellyRadius, jellyScaleX, jellyScaleY } = createGesture(true)
    const pan = __gestureMock.pan()

    pan.onStart?.({})
    pan.onChange?.({ translationY: -200 })

    expect(dragY.value).toBe(-74)
    expect(jellyScaleX.value).toBeCloseTo(0.92)
    expect(jellyScaleY.value).toBeCloseTo(1.08)
    expect(jellyRadius.value).toBeCloseTo(33)
  })

  test('springs drag and jelly back to rest when the gesture ends', () => {
    const { dragY, jellyRadius, jellyScaleX, jellyScaleY } = createGesture(true)
    const pan = __gestureMock.pan()
    pan.onStart?.({})
    pan.onChange?.({ translationY: 500 })

    pan.onFinalize?.({})

    expect(dragY.value).toBe(0)
    expect(jellyScaleX.value).toBe(1)
    expect(jellyScaleY.value).toBe(1)
    expect(jellyRadius.value).toBe(22)
    expect(withSpring).toHaveBeenCalledWith(0, { damping: 20, stiffness: 220 })
  })
})
