import { getBandBackdropOpacity } from './getBandBackdropOpacity'

const PIN_OFFSET = 96
const RAMP = 12

describe('getBandBackdropOpacity', () => {
  test('keeps the band copy invisible while the header sits in flow', () => {
    expect(getBandBackdropOpacity(0, PIN_OFFSET, RAMP)).toBe(0)
    expect(getBandBackdropOpacity(PIN_OFFSET - RAMP, PIN_OFFSET, RAMP)).toBe(0)
  })

  test('ramps the alpha across the last ramp dp before the pin', () => {
    expect(getBandBackdropOpacity(PIN_OFFSET - RAMP / 2, PIN_OFFSET, RAMP)).toBe(0.5)
  })

  test('makes the copy fully opaque exactly at the pin offset', () => {
    expect(getBandBackdropOpacity(PIN_OFFSET, PIN_OFFSET, RAMP)).toBe(1)
  })

  test('keeps the copy opaque once the header is pinned', () => {
    expect(getBandBackdropOpacity(PIN_OFFSET + 400, PIN_OFFSET, RAMP)).toBe(1)
  })

  test('steps at the pin offset when the ramp is disabled', () => {
    expect(getBandBackdropOpacity(PIN_OFFSET - 1, PIN_OFFSET, 0)).toBe(0)
    expect(getBandBackdropOpacity(PIN_OFFSET, PIN_OFFSET, 0)).toBe(1)
  })
})
