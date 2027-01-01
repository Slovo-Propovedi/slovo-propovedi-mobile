import {
  Easing,
  type SharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated'
import { createMenuPanGesture } from './createMenuPanGesture'

const mockedWithSequence = withSequence as jest.Mock
const mockedWithTiming = withTiming as jest.Mock

// Spec-pinned settle timings: phase 1 ease-out to the overshoot, phase 2 return.
const OVERSHOOT_PHASE = { duration: 140, easing: Easing.out(Easing.cubic) }
const RETURN_PHASE = { duration: 160, easing: Easing.inOut(Easing.quad) }

type GestureCallbacks = Record<string, ((...args: unknown[]) => unknown) | undefined>

const { __gestureMock } = jest.requireMock('react-native-gesture-handler') as {
  __gestureMock: {
    pan: () => GestureCallbacks
    pans: () => GestureCallbacks[]
    reset: () => void
  }
}

const shared = (value: number) => ({ value }) as SharedValue<number>
const sharedBool = (value: boolean) => ({ value }) as SharedValue<boolean>

const createScrollGate = ({ scrollMax = 0, scrollY = 0 } = {}) => ({
  gateResolved: sharedBool(false),
  scrollMax: shared(scrollMax),
  scrollY: shared(scrollY),
  touchStartY: shared(0),
})

const createGesture = (
  canDrag: boolean,
  touchOnly = false,
  scrollGate?: ReturnType<typeof createScrollGate>,
) => {
  const drag = {
    contentY: shared(0),
    dragStart: shared(0),
    dragY: shared(0),
    glowOpacity: shared(0),
    glowX: shared(0),
    glowY: shared(0),
    jellyRadius: shared(28),
    jellyScaleX: shared(1),
    jellyScaleY: shared(1),
  }

  const gesture = createMenuPanGesture({ baseRadius: 28, canDrag, drag, scrollGate, touchOnly })

  return { ...drag, gesture, scrollGate }
}

const createStateManager = () => ({ activate: jest.fn(), fail: jest.fn() })

const touchAt = (x: number, y: number) => ({
  allTouches: [{ id: 1, x, y }],
  changedTouches: [{ id: 1, x, y }],
})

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
    expect(jellyRadius.value).toBeCloseTo(28 * (1 + 0.5 * (10 / 60)))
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
    expect(jellyRadius.value).toBeCloseTo(42)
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
    expect(jellyRadius.value).toBeCloseTo(42)
  })

  test('tracks the touch glow at the finger from raw touches and fades it out on release', () => {
    const { gesture, glowOpacity, glowX, glowY } = createGesture(true)
    const pan = __gestureMock.pan()

    pan.onTouchesDown?.(touchAt(30, 40))
    expect(glowX.value).toBe(30)
    expect(glowY.value).toBe(40)
    expect(glowOpacity.value).toBe(1)
    expect(withTiming).toHaveBeenCalledWith(1, { duration: 100 })

    mockedWithTiming.mockClear()
    pan.onTouchesMove?.(touchAt(36, 58))
    expect(glowX.value).toBe(36)
    expect(glowY.value).toBe(58)
    expect(withTiming).not.toHaveBeenCalled()

    pan.onTouchesUp?.(touchAt(36, 58))
    expect(glowOpacity.value).toBe(0)
    expect(withTiming).toHaveBeenCalledWith(0, { duration: 150 })
    expect(gesture).toBeDefined()
  })

  test('fades the glow out when touches are cancelled', () => {
    const { glowOpacity } = createGesture(true)
    const pan = __gestureMock.pan()

    pan.onTouchesDown?.(touchAt(30, 40))
    mockedWithTiming.mockClear()
    pan.onTouchesCancelled?.(touchAt(30, 40))

    expect(glowOpacity.value).toBe(0)
    expect(withTiming).toHaveBeenCalledWith(0, { duration: 150 })
  })

  test('drives the glow from touches without writing drag or jelly values', () => {
    const { contentY, dragStart, dragY, jellyRadius, jellyScaleX, jellyScaleY } =
      createGesture(true)
    const pan = __gestureMock.pan()

    pan.onTouchesDown?.(touchAt(30, 40))
    pan.onTouchesMove?.(touchAt(36, 58))

    expect(dragY.value).toBe(0)
    expect(contentY.value).toBe(0)
    expect(dragStart.value).toBe(0)
    expect(jellyScaleX.value).toBe(1)
    expect(jellyScaleY.value).toBe(1)
    expect(jellyRadius.value).toBe(28)
  })

  test('does not drive the glow from pan activation', () => {
    const { glowOpacity } = createGesture(true)
    const pan = __gestureMock.pan()

    pan.onStart?.({ x: 10, y: 20 })

    expect(glowOpacity.value).toBe(0)
  })

  test('touch-only mode keeps the pan enabled for touches while never claiming the drag', () => {
    const { contentY, dragY, glowOpacity, glowX, glowY } = createGesture(false, true)
    const pan = __gestureMock.pan()

    expect(pan.enabled).toBe(true)
    expect(pan.manualActivation).toBe(true)
    pan.onTouchesDown?.(touchAt(20, 25))
    expect(glowX.value).toBe(20)
    expect(glowY.value).toBe(25)
    expect(glowOpacity.value).toBe(1)
    expect(withTiming).toHaveBeenCalledWith(1, { duration: 100 })

    pan.onChange?.({ translationY: 100 })
    pan.onFinalize?.({})

    expect(dragY.value).toBe(0)
    expect(contentY.value).toBe(0)
  })

  test('scroll mode fails the edge gate immediately for an in-range drag', () => {
    const scrollGate = createScrollGate({ scrollMax: 400, scrollY: 120 })
    createGesture(false, false, scrollGate)
    const edgePan = __gestureMock.pan()
    const manager = createStateManager()

    edgePan.onTouchesDown?.(touchAt(20, 40), manager)
    edgePan.onTouchesMove?.(touchAt(20, 30), manager)

    expect(manager.fail).toHaveBeenCalledTimes(1)
    expect(manager.activate).not.toHaveBeenCalled()
  })

  test('scroll mode activates at the top edge on a downward pull, once', () => {
    const scrollGate = createScrollGate({ scrollMax: 400, scrollY: 0 })
    createGesture(false, false, scrollGate)
    const edgePan = __gestureMock.pan()
    const manager = createStateManager()

    edgePan.onTouchesDown?.(touchAt(20, 40), manager)
    edgePan.onTouchesMove?.(touchAt(20, 50), manager)
    edgePan.onTouchesMove?.(touchAt(20, 70), manager)

    expect(manager.activate).toHaveBeenCalledTimes(1)
    expect(manager.fail).not.toHaveBeenCalled()
  })

  test('scroll mode activates at the bottom edge on an upward pull', () => {
    const scrollGate = createScrollGate({ scrollMax: 400, scrollY: 400 })
    createGesture(false, false, scrollGate)
    const edgePan = __gestureMock.pan()
    const manager = createStateManager()

    edgePan.onTouchesDown?.(touchAt(20, 40), manager)
    edgePan.onTouchesMove?.(touchAt(20, 25), manager)

    expect(manager.activate).toHaveBeenCalledTimes(1)
    expect(manager.fail).not.toHaveBeenCalled()
  })

  test('scroll mode fails the edge gate when pulling away from the edge', () => {
    const scrollGate = createScrollGate({ scrollMax: 400, scrollY: 0 })
    createGesture(false, false, scrollGate)
    const edgePan = __gestureMock.pan()
    const manager = createStateManager()

    edgePan.onTouchesDown?.(touchAt(20, 40), manager)
    edgePan.onTouchesMove?.(touchAt(20, 25), manager)

    expect(manager.fail).toHaveBeenCalledTimes(1)
    expect(manager.activate).not.toHaveBeenCalled()
  })

  test('scroll mode keeps the glow pan tracking touches while the edge gate fails', () => {
    const { glowOpacity, glowX, glowY } = createGesture(
      false,
      false,
      createScrollGate({ scrollMax: 400, scrollY: 120 }),
    )
    const [edgePan, glowPan] = __gestureMock.pans()
    const manager = createStateManager()

    edgePan.onTouchesDown?.(touchAt(20, 40), manager)
    edgePan.onTouchesMove?.(touchAt(20, 30), manager)
    expect(manager.fail).toHaveBeenCalledTimes(1)

    glowPan.onTouchesDown?.(touchAt(20, 25))
    glowPan.onTouchesMove?.(touchAt(24, 30))
    expect(glowX.value).toBe(24)
    expect(glowY.value).toBe(30)
    expect(glowOpacity.value).toBe(1)

    glowPan.onTouchesUp?.(touchAt(24, 30))
    expect(glowOpacity.value).toBe(0)
  })

  test('scroll mode writes the drag path once the edge gate activates and settles on release', () => {
    const scrollGate = createScrollGate({ scrollMax: 400, scrollY: 0 })
    const { contentY, dragY } = createGesture(false, false, scrollGate)
    const edgePan = __gestureMock.pan()
    const manager = createStateManager()

    edgePan.onTouchesDown?.(touchAt(20, 40), manager)
    edgePan.onTouchesMove?.(touchAt(20, 50), manager)
    edgePan.onStart?.({})
    edgePan.onChange?.({ translationY: 10 })
    expect(dragY.value).toBe(3)
    expect(contentY.value).toBe(3)

    edgePan.onFinalize?.({})
    expect(dragY.value).toBe(0)
    expect(contentY.value).toBe(0)
  })

  test('settles a down-drag release through one opposite overshoot, then rest', () => {
    const { contentY, dragY, jellyRadius, jellyScaleX, jellyScaleY } = createGesture(true)
    const pan = __gestureMock.pan()
    pan.onStart?.({})
    pan.onChange?.({ translationY: 500 })
    mockedWithTiming.mockClear()
    mockedWithSequence.mockClear()

    pan.onFinalize?.({})

    expect(dragY.value).toBe(0)
    expect(contentY.value).toBe(0)
    expect(jellyScaleX.value).toBe(1)
    expect(jellyScaleY.value).toBe(1)
    expect(jellyRadius.value).toBe(28)
    expect(withSpring).not.toHaveBeenCalled()

    expect(mockedWithSequence).toHaveBeenCalledTimes(5)
    // Offsets overshoot opposite to the pull (down +, so up −), capped 8/20 px.
    expectSettle(0, -0.35 * 10, 0)
    expectSettle(1, -0.35 * 30, 0)
    // Deform crosses rest by 40% of its displaced delta, then returns.
    expectSettle(2, 1 - 0.4 * (0.92 - 1), 1)
    expectSettle(3, 1 - 0.4 * (1.08 - 1), 1)
    expectSettle(4, 28 - 0.4 * (42 - 28), 28)
  })

  test('mirrors the single overshoot for an upward pull', () => {
    const { contentY, dragY, jellyRadius, jellyScaleX, jellyScaleY } = createGesture(true)
    const pan = __gestureMock.pan()
    pan.onStart?.({})
    pan.onChange?.({ translationY: -500 })
    mockedWithTiming.mockClear()
    mockedWithSequence.mockClear()

    pan.onFinalize?.({})

    expect(dragY.value).toBe(0)
    expect(contentY.value).toBe(0)
    expect(jellyScaleX.value).toBe(1)
    expect(jellyScaleY.value).toBe(1)
    expect(jellyRadius.value).toBe(28)
    expect(withSpring).not.toHaveBeenCalled()

    expect(mockedWithSequence).toHaveBeenCalledTimes(5)
    expectSettle(0, 0.35 * 10, 0)
    expectSettle(1, 0.35 * 30, 0)
    expectSettle(2, 1 - 0.4 * (1.08 - 1), 1)
    expectSettle(3, 1 - 0.4 * (1.08 - 1), 1)
    expectSettle(4, 28 - 0.4 * (42 - 28), 28)
  })

  test('caps the offset overshoot at 8px container and 20px content', () => {
    const { contentY, dragY } = createGesture(true)
    const pan = __gestureMock.pan()
    dragY.value = -100
    contentY.value = -100
    mockedWithTiming.mockClear()
    mockedWithSequence.mockClear()

    pan.onFinalize?.({})

    expectSettle(0, 8, 0)
    expectSettle(1, 20, 0)
  })
})

const expectSettle = (index: number, overshoot: number, rest: number) => {
  const [sequenceOvershoot, sequenceRest] = mockedWithSequence.mock.calls[index]

  expect(sequenceOvershoot).toBeCloseTo(overshoot)
  expect(sequenceRest).toBe(rest)

  const [phase1, phase1Config] = mockedWithTiming.mock.calls[index * 2]
  const [phase2, phase2Config] = mockedWithTiming.mock.calls[index * 2 + 1]

  expect(phase1).toBeCloseTo(overshoot)
  expect(phase1Config).toEqual(OVERSHOOT_PHASE)
  expect(phase2).toBe(rest)
  expect(phase2Config).toEqual(RETURN_PHASE)
}
