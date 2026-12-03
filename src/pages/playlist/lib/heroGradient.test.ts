import { INDENTS } from 'shared/ui/theme'
import {
  getHeroGradientColors,
  HERO_GRADIENT_LOCATIONS,
  HERO_GRADIENT_OVERLAP,
} from './heroGradient'

describe('getHeroGradientColors', () => {
  test('fades from clear artwork to the raw dominant, solid at the bottom', () => {
    expect(getHeroGradientColors('#123456')).toEqual([
      'rgba(18, 52, 86, 0)',
      'rgba(18, 52, 86, 0.8)',
      '#123456',
    ])
  })

  test('paints the raw dominant so the solid stop matches the page background', () => {
    expect(getHeroGradientColors('#123456')[2]).toBe('#123456')
  })

  test('reaches the palette-dominant stop by the title band, not past it', () => {
    expect(HERO_GRADIENT_LOCATIONS).toEqual([0, 0.4, 1])
  })

  test('extends the solid stop past the controls row by one medium inset', () => {
    expect(HERO_GRADIENT_OVERLAP).toBe(INDENTS.medium)
  })
})
