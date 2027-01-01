import { getMenuMaxWidth, MENU_MAX_WIDTH, MENU_MAX_WIDTH_RATIO } from './menuConstants'

describe('getMenuMaxWidth', () => {
  test('uses the absolute ceiling on a large desktop viewport', () => {
    expect(getMenuMaxWidth({ height: 900, width: 1440 })).toBe(MENU_MAX_WIDTH)
  })

  test('caps to 55% of the narrow side on a phone viewport', () => {
    expect(getMenuMaxWidth({ height: 844, width: 390 })).toBe(390 * MENU_MAX_WIDTH_RATIO)
  })

  test('measures the narrow side as the smaller of width and height', () => {
    expect(getMenuMaxWidth({ height: 500, width: 500 })).toBe(275)
    expect(getMenuMaxWidth({ height: 400, width: 900 })).toBe(400 * MENU_MAX_WIDTH_RATIO)
  })
})
