import {
  holdDelivery,
  INSETS_SETTLE_MS,
  isRotationStorm,
  noteDeliveryOrientation,
  resetInsetsStormForTests,
} from './insetsCacheStorm'

const SETTLED = { bottom: 34, left: 0, right: 0, top: 32 }
const LATER = { bottom: 0, left: 48, right: 0, top: 0 }

describe('insetsCacheStorm', () => {
  beforeEach(() => {
    jest.useFakeTimers()
    jest.setSystemTime(0)
    resetInsetsStormForTests()
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  test('applies the held delivery when the settle window elapses', () => {
    noteDeliveryOrientation('portrait')
    noteDeliveryOrientation('landscape')
    const apply = jest.fn()

    holdDelivery(SETTLED, 'portrait', apply)
    jest.advanceTimersByTime(INSETS_SETTLE_MS - 1)
    expect(apply).not.toHaveBeenCalled()

    jest.advanceTimersByTime(1)
    expect(apply).toHaveBeenCalledWith(SETTLED, 'portrait')
  })

  test('the latest held delivery wins at the deadline', () => {
    noteDeliveryOrientation('portrait')
    noteDeliveryOrientation('landscape')
    const apply = jest.fn()

    holdDelivery(SETTLED, 'portrait', apply)
    jest.advanceTimersByTime(100)
    holdDelivery(LATER, 'landscape', apply)

    jest.advanceTimersByTime(INSETS_SETTLE_MS - 100)
    expect(apply).toHaveBeenCalledTimes(1)
    expect(apply).toHaveBeenCalledWith(LATER, 'landscape')
  })

  test('the flip window is measured from the orientation change', () => {
    noteDeliveryOrientation('portrait')
    expect(isRotationStorm()).toBe(false)

    noteDeliveryOrientation('landscape')
    expect(isRotationStorm()).toBe(true)

    jest.advanceTimersByTime(INSETS_SETTLE_MS)
    expect(isRotationStorm()).toBe(false)
  })

  test('reset cancels a pending held delivery', () => {
    noteDeliveryOrientation('portrait')
    noteDeliveryOrientation('landscape')
    const apply = jest.fn()

    holdDelivery(SETTLED, 'portrait', apply)
    resetInsetsStormForTests()
    jest.advanceTimersByTime(INSETS_SETTLE_MS)

    expect(apply).not.toHaveBeenCalled()
  })
})
