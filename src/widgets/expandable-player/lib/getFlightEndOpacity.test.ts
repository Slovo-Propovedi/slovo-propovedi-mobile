import { getFlightEndOpacity } from './getFlightEndOpacity'

const FLIGHT_END_START = 0.85

describe('getFlightEndOpacity', () => {
  test('stays hidden through the whole body of the flight', () => {
    expect(getFlightEndOpacity(0)).toBe(0)
    expect(getFlightEndOpacity(0.5)).toBe(0)
    expect(getFlightEndOpacity(0.7)).toBe(0)
    expect(getFlightEndOpacity(FLIGHT_END_START)).toBe(0)
  })

  test('ramps linearly to full over the final window and clamps outside it', () => {
    const midpoint = (FLIGHT_END_START + 1) / 2

    expect(getFlightEndOpacity(midpoint)).toBeCloseTo(0.5, 10)
    expect(getFlightEndOpacity(1)).toBe(1)
    expect(getFlightEndOpacity(1.2)).toBe(1)
    expect(getFlightEndOpacity(-0.2)).toBe(0)
  })
})
