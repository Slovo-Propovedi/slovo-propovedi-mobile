import { getHeroGradientColors, HERO_GRADIENT_LOCATIONS } from './heroGradient'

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
