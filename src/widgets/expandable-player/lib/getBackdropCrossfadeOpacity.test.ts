import { getBackdropCrossfadeOpacity } from './getBackdropCrossfadeOpacity'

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
