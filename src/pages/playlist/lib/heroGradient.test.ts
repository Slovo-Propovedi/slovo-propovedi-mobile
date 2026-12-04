import { INDENTS, withAlpha } from 'shared/ui/theme'
import {
  getHeroGradientColors,
  HERO_GRADIENT_LOCATIONS,
  HERO_GRADIENT_OVERLAP,
} from './heroGradient'

const PRIMARY = '#abcdef'

describe('getHeroGradientColors', () => {
  test('starts on the solid primary for a few pixels', () => {
    const stops = getHeroGradientColors(PRIMARY)

    expect(stops[0]).toBe(PRIMARY)
    expect(stops[1]).toBe(PRIMARY)
  })

  test('fades the same primary uniformly to full transparency', () => {
    expect(getHeroGradientColors(PRIMARY)).toEqual([PRIMARY, PRIMARY, withAlpha(PRIMARY, 0)])
  })

  test('never introduces another hue between the primary and the tail', () => {
    expect(getHeroGradientColors(PRIMARY)).toHaveLength(3)
  })

  test('holds the solid primary for a few pixels before the fade', () => {
    expect(HERO_GRADIENT_LOCATIONS).toEqual([0, 0.06, 1])
  })

  test('extends the solid stop past the controls row by one medium inset', () => {
    expect(HERO_GRADIENT_OVERLAP).toBe(INDENTS.medium)
  })
})
