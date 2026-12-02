import { getHeroGradientColors, getTitleScrimColor } from './heroGradient'

describe('getHeroGradientColors', () => {
  test('fades from clear artwork to the actual dominant color', () => {
    expect(getHeroGradientColors('#123456')).toEqual(['rgba(18, 52, 86, 0)', '#123456'])
  })
})

describe('getTitleScrimColor', () => {
  test('darkens the artwork behind white title text', () => {
    expect(getTitleScrimColor(true)).toBe('rgba(0, 0, 0, 0.2)')
  })

  test('lightens the artwork behind dark title text', () => {
    expect(getTitleScrimColor(false)).toBe('rgba(255, 255, 255, 0.2)')
  })
})
