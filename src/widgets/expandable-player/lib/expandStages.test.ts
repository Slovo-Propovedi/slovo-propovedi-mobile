import {
  EXPAND_PILL_CONTENT_FADE_END,
  EXPAND_SECONDARY_START,
  getExpandPillContentOpacity,
  getExpandSecondaryOpacity,
} from './expandStages'

describe('expand stage windows', () => {
  test('keeps the secondary reveal after the early pill-content fade', () => {
    expect(EXPAND_PILL_CONTENT_FADE_END).toBeLessThan(EXPAND_SECONDARY_START)
  })
})

describe('getExpandSecondaryOpacity', () => {
  test('stays transparent while the lead elements settle, then fades in quickly', () => {
    expect(getExpandSecondaryOpacity(0)).toBe(0)
    expect(getExpandSecondaryOpacity(EXPAND_SECONDARY_START)).toBe(0)
    expect(getExpandSecondaryOpacity((EXPAND_SECONDARY_START + 1) / 2)).toBeCloseTo(0.5, 10)
    expect(getExpandSecondaryOpacity(1)).toBe(1)
  })

  test('is fully visible under reduced motion', () => {
    expect(getExpandSecondaryOpacity(0, true)).toBe(1)
  })
})

describe('getExpandPillContentOpacity', () => {
  test('fades the remaining pill content out smoothly over the early flight window', () => {
    expect(getExpandPillContentOpacity(0)).toBe(1)
    expect(getExpandPillContentOpacity(EXPAND_PILL_CONTENT_FADE_END / 2)).toBeCloseTo(0.5, 10)
    expect(getExpandPillContentOpacity(EXPAND_PILL_CONTENT_FADE_END)).toBe(0)
    expect(getExpandPillContentOpacity(1)).toBe(0)
  })

  test('never disappears on the first drag frame', () => {
    expect(getExpandPillContentOpacity(0.001)).toBeGreaterThan(0.9)
  })

  test('reverses on collapse', () => {
    expect(getExpandPillContentOpacity(0.3)).toBe(0)
    expect(getExpandPillContentOpacity(EXPAND_PILL_CONTENT_FADE_END / 2)).toBeCloseTo(0.5, 10)
    expect(getExpandPillContentOpacity(0)).toBe(1)
  })

  test('reduced motion hides it instantly only once expanding', () => {
    expect(getExpandPillContentOpacity(0, true)).toBe(1)
    expect(getExpandPillContentOpacity(0.01, true)).toBe(0)
  })
})

describe('expand staging on the close path', () => {
  test('keeps the secondary controls staged out until their late window', () => {
    expect(getExpandSecondaryOpacity(0.9)).toBeLessThan(1)
    expect(getExpandSecondaryOpacity(0.7)).toBe(0)
    expect(getExpandSecondaryOpacity(0.5)).toBe(0)
  })
})
