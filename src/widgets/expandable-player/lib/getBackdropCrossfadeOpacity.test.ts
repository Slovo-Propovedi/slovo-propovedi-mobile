import {
  getBackdropCrossfadeOpacity,
  getFlightBackdropOpacity,
} from './getBackdropCrossfadeOpacity'

describe('getBackdropCrossfadeOpacity', () => {
  test('ramps linearly across the whole flight from glass to blurhash', () => {
    expect(getBackdropCrossfadeOpacity(0)).toBe(0)
    expect(getBackdropCrossfadeOpacity(0.01)).toBeCloseTo(0.01, 10)
    expect(getBackdropCrossfadeOpacity(0.3)).toBeCloseTo(0.3, 10)
    expect(getBackdropCrossfadeOpacity(0.6)).toBeCloseTo(0.6, 10)
    expect(getBackdropCrossfadeOpacity(1)).toBe(1)
  })

  test('has no threshold jump: a tiny drag move reveals a tiny bit of blurhash', () => {
    const samples = [0, 0.001, 0.01, 0.02, 0.05]
    const opacities = samples.map(getBackdropCrossfadeOpacity)

    for (let index = 1; index < opacities.length; index += 1) {
      expect(opacities[index]).toBeGreaterThan(opacities[index - 1])
      expect(opacities[index] - opacities[index - 1]).toBeLessThan(0.05)
    }
  })

  test('clamps out-of-range progress to the rest ends', () => {
    expect(getBackdropCrossfadeOpacity(-0.5)).toBe(0)
    expect(getBackdropCrossfadeOpacity(1.5)).toBe(1)
  })
})

describe('getFlightBackdropOpacity', () => {
  test('fades the textured backdrop out progressively with the collapse drag', () => {
    for (const p of [1, 0.8, 0.5, 0.3, 0.1, 0.02, 0])
      expect(getFlightBackdropOpacity(p)).toBeCloseTo(getBackdropCrossfadeOpacity(p), 10)
  })

  test('stays monotonic through the exact-zero settle endpoint with no jump', () => {
    const sweep = [0.05, 0.02, 0.01, 0.001, 0]
    const opacities = sweep.map(getFlightBackdropOpacity)

    for (let index = 1; index < opacities.length; index += 1)
      expect(opacities[index]).toBeLessThanOrEqual(opacities[index - 1])

    expect(opacities.at(-1)).toBe(0)
  })

  test('keeps the progressive crossfade while expanding', () => {
    expect(getFlightBackdropOpacity(0.3)).toBeCloseTo(0.3, 10)
    expect(getFlightBackdropOpacity(0.6)).toBeCloseTo(0.6, 10)
    expect(getFlightBackdropOpacity(1)).toBe(1)
  })
})
