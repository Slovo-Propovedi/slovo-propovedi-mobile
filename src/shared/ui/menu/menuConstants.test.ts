import { getMenuMaxWidth, MENU_MAX_WIDTH } from './menuConstants'

describe('getMenuMaxWidth', () => {
  test('uses the absolute ceiling on a large desktop viewport', () => {
    expect(getMenuMaxWidth({ height: 900, width: 1440 })).toBe(MENU_MAX_WIDTH)
  })

  test('caps to 70% of the screen width on a phone viewport', () => {
    expect(getMenuMaxWidth({ height: 844, width: 390 })).toBe(273)
  })

  test('measures the screen width, not the narrow side', () => {
    expect(getMenuMaxWidth({ height: 500, width: 500 })).toBe(MENU_MAX_WIDTH)
    expect(getMenuMaxWidth({ height: 900, width: 400 })).toBe(280)
  })
})
