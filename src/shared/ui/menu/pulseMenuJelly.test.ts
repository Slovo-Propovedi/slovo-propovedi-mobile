import {
  Easing,
  type SharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated'
import { pulseMenuJelly } from './pulseMenuJelly'

const mockedWithSequence = withSequence as jest.Mock
const mockedWithTiming = withTiming as jest.Mock

// Same settle phases as the pan-release settle.
const OVERSHOOT_PHASE = { duration: 140, easing: Easing.out(Easing.cubic) }
const RETURN_PHASE = { duration: 160, easing: Easing.inOut(Easing.quad) }

const shared = (value: number) => ({ value }) as SharedValue<number>

const createDrag = () => ({
  contentY: shared(0),
  dragStart: shared(0),
  dragY: shared(0),
  glowOpacity: shared(0),
  glowX: shared(0),
  glowY: shared(0),
  jellyRadius: shared(28),
  jellyScaleX: shared(1),
  jellyScaleY: shared(1),
})

const pulse = (direction: 'down' | 'up', strength?: number) => {
  const drag = createDrag()
  pulseMenuJelly({ baseRadius: 28, direction, drag, strength })

  return drag
}

describe('pulseMenuJelly', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('writes the damped down impulse then settles with the deterministic sequence', () => {
    const drag = pulse('down')

    expect(withSpring).not.toHaveBeenCalled()
    // Impulse: container capped 10, content 18, jelly k at 60% ramp (0.048).
    expect(mockedWithSequence).toHaveBeenCalledTimes(5)
    expectSettle(0, -0.35 * 10, 0)
    expectSettle(1, -0.35 * 18, 0)
    expectSettle(2, 1 - 0.4 * (1 - 0.048 - 1), 1)
    expectSettle(3, 1 - 0.4 * (1 + 0.048 - 1), 1)
    expectSettle(4, 28 - 0.4 * (28 * 1.3 - 28), 28)
    expect(drag.dragY.value).toBe(0)
    expect(drag.contentY.value).toBe(0)
    expect(drag.jellyScaleX.value).toBe(1)
    expect(drag.jellyScaleY.value).toBe(1)
    expect(drag.jellyRadius.value).toBe(28)
  })

  test('mirrors the impulse and overshoot for an upward pulse', () => {
    pulse('up')

    expect(mockedWithSequence).toHaveBeenCalledTimes(5)
    expectSettle(0, 0.35 * 10, 0)
    expectSettle(1, 0.35 * 18, 0)
    // Pull up widens the width instead of narrowing it.
    expectSettle(2, 1 - 0.4 * (1 + 0.048 - 1), 1)
    expectSettle(3, 1 - 0.4 * (1 + 0.048 - 1), 1)
    expectSettle(4, 28 - 0.4 * (28 * 1.3 - 28), 28)
  })

  test('scales the impulse by strength', () => {
    pulse('down', 0.5)

    // Half impulse: raw 30px → damped 9px on both layers, jelly k at 30% ramp (0.024).
    expectSettle(0, -0.35 * 9, 0)
    expectSettle(1, -0.35 * 9, 0)
    expectSettle(2, 1 - 0.4 * (1 - 0.024 - 1), 1)
    expectSettle(3, 1 - 0.4 * (1 + 0.024 - 1), 1)
    expectSettle(4, 28 - 0.4 * (28 * 1.15 - 28), 28)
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
