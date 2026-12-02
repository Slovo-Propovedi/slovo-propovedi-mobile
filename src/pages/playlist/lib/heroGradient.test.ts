import { INDENTS } from 'shared/ui/theme'
import {
  getHeroGradientColors,
  HERO_GRADIENT_LOCATIONS,
  HERO_GRADIENT_OVERLAP,
} from './heroGradient'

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

  test('extends the solid stop past the controls row by one medium inset', () => {
    expect(HERO_GRADIENT_OVERLAP).toBe(INDENTS.medium)
  })
})
