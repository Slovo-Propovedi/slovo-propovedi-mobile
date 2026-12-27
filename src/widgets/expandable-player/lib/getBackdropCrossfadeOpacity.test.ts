import {
  getBackdropCrossfadeOpacity,
  getFlightBackdropOpacity,
} from './getBackdropCrossfadeOpacity'
import { getGlassCrossfadeOpacity } from './getGlassCrossfadeOpacity'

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
  test('keeps the textured backdrop visible through collapse and the settle handover', () => {
    for (const p of [1, 0.8, 0.5, 0.3, 0.1, 0.02, 0]) {
      const backdrop = getFlightBackdropOpacity(p, 1, true, false)
      const blur = 1 - getGlassCrossfadeOpacity(1)

      expect(Math.max(backdrop, blur)).toBeGreaterThan(0.5)
    }

    // Settle handover: the blur glass crossfades in while the backdrop holds the surface.
    for (const mix of [1, 0.75, 0.5, 0.25, 0.1]) {
      const backdrop = getFlightBackdropOpacity(0, mix, false, false)
      const blur = 1 - getGlassCrossfadeOpacity(mix)

      expect(backdrop).toBeCloseTo(getGlassCrossfadeOpacity(mix), 10)
      expect(Math.max(backdrop, blur)).toBeGreaterThanOrEqual(0.5)
    }

    // True rest releases the backdrop to the translucent pill glass.
    expect(getFlightBackdropOpacity(0, 0, false, false)).toBe(0)
  })

  test('keeps the progressive crossfade while expanding', () => {
    expect(getFlightBackdropOpacity(0.3, 1, false, false)).toBeCloseTo(0.3, 10)
    expect(getFlightBackdropOpacity(0.6, 1, false, true)).toBeCloseTo(0.6, 10)
    expect(getFlightBackdropOpacity(1, 1, true, false)).toBe(1)
  })
})
