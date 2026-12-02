import { getScrimmedColor } from 'shared/ui/dark-scrim'
import { INDENTS } from 'shared/ui/theme'
import {
  getHeroGradientColors,
  HERO_GRADIENT_LOCATIONS,
  HERO_GRADIENT_OVERLAP,
} from './heroGradient'

describe('getHeroGradientColors', () => {
  test('fades from clear artwork to a scrimmed palette band before the solid color', () => {
    expect(getHeroGradientColors('#123456')).toEqual([
      'rgba(13, 36, 60, 0)',
      'rgba(13, 36, 60, 0.8)',
      'rgba(13, 36, 60, 1)',
    ])
  })

  test('paints the same scrimmed color the page background shows under the scrim', () => {
    expect(getHeroGradientColors('#123456')[2]).toBe(getScrimmedColor('#123456'))
  })

  test('reaches the palette-dominant stop by the title band, not past it', () => {
    expect(HERO_GRADIENT_LOCATIONS).toEqual([0, 0.4, 1])
  })

  test('extends the solid stop past the controls row by one medium inset', () => {
    expect(HERO_GRADIENT_OVERLAP).toBe(INDENTS.medium)
  })
})
