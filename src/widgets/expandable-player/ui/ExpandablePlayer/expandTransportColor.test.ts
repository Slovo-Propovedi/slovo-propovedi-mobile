import { getTitleColorProgress } from './expandTitleColor'
import { getTransportIconColorProgress } from './expandTransportColor'

const FLIGHT_SAMPLES = [0.01, 0.1, 0.25, 0.42, 0.5, 0.75, 0.9, 0.99, 1]

describe('transport icon colour driver', () => {
  test('is the dark rest tint only at the collapsed pill rest', () => {
    expect(getTransportIconColorProgress(0)).toBe(0)
  })

  test('flips white on the first flight frame and holds that value through the flight', () => {
    const atFlightStart = getTransportIconColorProgress(FLIGHT_SAMPLES[0])

    expect(atFlightStart).toBe(1)
    for (const progress of FLIGHT_SAMPLES)
      expect(getTransportIconColorProgress(progress)).toBe(atFlightStart)
  })

  test('does not wait for the title text band midpoint', () => {
    expect(getTitleColorProgress(FLIGHT_SAMPLES[0])).toBe(0)
    expect(getTransportIconColorProgress(FLIGHT_SAMPLES[0])).toBe(1)
  })
})
