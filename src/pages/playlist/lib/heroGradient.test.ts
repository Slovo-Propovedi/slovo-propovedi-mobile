import { getHeroGradientColors, getTitleScrimColor, HERO_GRADIENT_LOCATIONS } from './heroGradient'

describe('getHeroGradientColors', () => {
  test('fades from clear artwork to a palette-dominant band before the solid color', () => {
    expect(getHeroGradientColors('#123456')).toEqual([
      'rgba(18, 52, 86, 0)',
      'rgba(18, 52, 86, 0.8)',
      '#123456',
    ])
  })

  test('reaches the palette-dominant stop by the title band, not past it', () => {
    expect(HERO_GRADIENT_LOCATIONS).toEqual([0, 0.4, 1])
  })
})

describe('getTitleScrimColor', () => {
  test('darkens the tinted band just enough behind white title text', () => {
    expect(getTitleScrimColor(true)).toBe('rgba(0, 0, 0, 0.1)')
  })

  test('lightens the tinted band just enough behind dark title text', () => {
    expect(getTitleScrimColor(false)).toBe('rgba(255, 255, 255, 0.1)')
  })
})
