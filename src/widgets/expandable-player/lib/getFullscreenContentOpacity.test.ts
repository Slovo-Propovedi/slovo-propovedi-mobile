import { getFullscreenContentOpacity } from './getFullscreenContentOpacity'

describe('getFullscreenContentOpacity', () => {
  test('is fully visible by the early reveal end of the expand', () => {
    expect(getFullscreenContentOpacity(0.35)).toBe(1)
    expect(getFullscreenContentOpacity(0.6)).toBe(1)
    expect(getFullscreenContentOpacity(1)).toBe(1)
  })

  test('fades in during the first third of the sheet growth', () => {
    expect(getFullscreenContentOpacity(0)).toBe(0)
    expect(getFullscreenContentOpacity(0.175)).toBeCloseTo(0.5, 5)
    expect(getFullscreenContentOpacity(0.3)).toBeGreaterThan(0.8)
  })

  test('fades out symmetrically on collapse', () => {
    expect(getFullscreenContentOpacity(0.35)).toBe(1)
    expect(getFullscreenContentOpacity(0.175)).toBeCloseTo(0.5, 5)
    expect(getFullscreenContentOpacity(0)).toBe(0)
  })

  test('clamps progress outside the 0..1 range', () => {
    expect(getFullscreenContentOpacity(-0.2)).toBe(0)
    expect(getFullscreenContentOpacity(1.4)).toBe(1)
  })
})
