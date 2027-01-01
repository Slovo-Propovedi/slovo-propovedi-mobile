import { type SharedValue, withSpring, withTiming } from 'react-native-reanimated'
import { createMenuPanGesture } from './createMenuPanGesture'
import { MENU_SETTLE_DEFORM_SPRING, MENU_SETTLE_OFFSETS_SPRING } from './menuConstants'

const { __gestureMock } = jest.requireMock('react-native-gesture-handler') as {
  __gestureMock: {
    pan: () => Record<string, ((...args: unknown[]) => unknown) | undefined>
    reset: () => void
  }
}

const shared = (value: number) => ({ value }) as SharedValue<number>

const createGesture = (canDrag: boolean) => {
  const drag = {
    contentY: shared(0),
    dragStart: shared(0),
    dragY: shared(0),
    glowOpacity: shared(0),
    glowX: shared(0),
    glowY: shared(0),
    jellyRadius: shared(22),
    jellyScaleX: shared(1),
    jellyScaleY: shared(1),
  }

  const gesture = createMenuPanGesture({ baseRadius: 22, canDrag, drag })

  return { ...drag, gesture }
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

  test('rubber-bands immediately (no 1:1 free travel) and caps container at 10px', () => {
    const { contentY, dragY, jellyRadius, jellyScaleX, jellyScaleY } = createGesture(true)
    const pan = __gestureMock.pan()

    pan.onStart?.({})
    pan.onChange?.({ translationY: 10 })

    expect(dragY.value).toBe(3)
    expect(contentY.value).toBe(3)
    expect(jellyScaleX.value).toBeCloseTo(1 - 0.08 * (10 / 60))
    expect(jellyScaleY.value).toBeCloseTo(1 + 0.08 * (10 / 60))
    expect(jellyRadius.value).toBeCloseTo(22 * (1 + 0.5 * (10 / 60)))
  })

  test('caps container at 10px and content at 30px for large downward drags', () => {
    const { contentY, dragY, jellyRadius, jellyScaleX, jellyScaleY } = createGesture(true)
    const pan = __gestureMock.pan()

    pan.onStart?.({})
    pan.onChange?.({ translationY: 500 })

    expect(dragY.value).toBe(10)
    expect(contentY.value).toBe(30)
    expect(jellyScaleX.value).toBeCloseTo(0.92)
    expect(jellyScaleY.value).toBeCloseTo(1.08)
    expect(jellyRadius.value).toBeCloseTo(33)
  })

  test('applies pull-up jelly sign (widens width) and caps for large upward drags', () => {
    const { contentY, dragY, jellyRadius, jellyScaleX, jellyScaleY } = createGesture(true)
    const pan = __gestureMock.pan()

    pan.onStart?.({})
    pan.onChange?.({ translationY: -500 })

    expect(dragY.value).toBe(-10)
    expect(contentY.value).toBe(-30)
    expect(jellyScaleX.value).toBeCloseTo(1.08)
    expect(jellyScaleY.value).toBeCloseTo(1.08)
    expect(jellyRadius.value).toBeCloseTo(33)
  })

  test('tracks the touch glow at the finger while dragging and fades it out on release', () => {
    const { gesture, glowOpacity, glowX, glowY } = createGesture(true)
    const pan = __gestureMock.pan()

    pan.onStart?.({ x: 30, y: 40 })
    expect(glowX.value).toBe(30)
    expect(glowY.value).toBe(40)
    expect(glowOpacity.value).toBe(1)
    expect(withTiming).toHaveBeenCalledWith(1, { duration: 100 })

    pan.onChange?.({ translationY: 10, x: 36, y: 58 })
    expect(glowX.value).toBe(36)
    expect(glowY.value).toBe(58)

    pan.onFinalize?.({})
    expect(glowOpacity.value).toBe(0)
    expect(withTiming).toHaveBeenCalledWith(0, { duration: 150 })
    expect(gesture).toBeDefined()
  })

  test('springs offsets fast and deform with a softer compensation spring on release', () => {
    const { contentY, dragY, jellyRadius, jellyScaleX, jellyScaleY } = createGesture(true)
    const pan = __gestureMock.pan()
    pan.onStart?.({})
    pan.onChange?.({ translationY: 500 })

    pan.onFinalize?.({})

    expect(dragY.value).toBe(0)
    expect(contentY.value).toBe(0)
    expect(jellyScaleX.value).toBe(1)
    expect(jellyScaleY.value).toBe(1)
    expect(jellyRadius.value).toBe(22)

    // Offsets: near-critically damped (no visible wobble), fast attack.
    expect(withSpring).toHaveBeenCalledWith(0, MENU_SETTLE_OFFSETS_SPRING)
    // Deform: softer single overshoot past rest (size compensation), no second swing.
    expect(withSpring).toHaveBeenCalledWith(1, MENU_SETTLE_DEFORM_SPRING)
    expect(withSpring).toHaveBeenCalledWith(22, MENU_SETTLE_DEFORM_SPRING)

    const ratio = (spring: { damping: number; stiffness: number }) =>
      spring.damping / (2 * Math.sqrt(spring.stiffness))
    const offsetsRatio = ratio(MENU_SETTLE_OFFSETS_SPRING)
    const deformRatio = ratio(MENU_SETTLE_DEFORM_SPRING)

    // Offsets return immediately with only a tiny follow-through.
    expect(offsetsRatio).toBeGreaterThanOrEqual(0.85)
    expect(offsetsRatio).toBeLessThanOrEqual(1.0)
    // Deform crosses rest once (compensation arc), then settles.
    expect(deformRatio).toBeGreaterThanOrEqual(0.7)
    expect(deformRatio).toBeLessThanOrEqual(0.8)
    // Compensation requires the softer spring.
    expect(deformRatio).toBeLessThan(offsetsRatio)
  })
})
