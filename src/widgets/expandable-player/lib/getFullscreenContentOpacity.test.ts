import { getFullscreenContentOpacity } from './getFullscreenContentOpacity'

describe('getFullscreenContentOpacity', () => {
  test('stays visible for the whole sheet flight', () => {
    expect(getFullscreenContentOpacity(0.001)).toBe(1)
    expect(getFullscreenContentOpacity(0.175)).toBe(1)
    expect(getFullscreenContentOpacity(0.35)).toBe(1)
    expect(getFullscreenContentOpacity(1)).toBe(1)
  })

  test('hides only at the collapsed rest where the mini pill owns the screen', () => {
    expect(getFullscreenContentOpacity(0)).toBe(0)
    expect(getFullscreenContentOpacity(-0.2)).toBe(0)
  })
})
