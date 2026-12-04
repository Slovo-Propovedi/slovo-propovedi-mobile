import { INDENTS, withAlpha } from 'shared/ui/theme'
import {
  getHeroGradientColors,
  HERO_GRADIENT_LOCATIONS,
  HERO_GRADIENT_OVERLAP,
} from './heroGradient'

const PRIMARY = '#abcdef'
const BOTTOM = '#123456'

describe('getHeroGradientColors', () => {
  test('fades artwork into the solid primary, holds it, then ramps to the bottom color', () => {
    expect(getHeroGradientColors(PRIMARY, BOTTOM)).toEqual([
      withAlpha(PRIMARY, 0),
      PRIMARY,
      PRIMARY,
      BOTTOM,
    ])
  })

  test('starts as the solid primary so it meets the primary block without an edge', () => {
    const stops = getHeroGradientColors(PRIMARY, BOTTOM)

    expect(stops[1]).toBe(PRIMARY)
    expect(stops[2]).toBe(PRIMARY)
  })

  test('ends on the page bottom color so the ramp matches the list background', () => {
    expect(getHeroGradientColors(PRIMARY, BOTTOM).at(-1)).toBe(BOTTOM)
  })

  test('holds the solid primary past the seam before ramping to the bottom color', () => {
    expect(HERO_GRADIENT_LOCATIONS).toEqual([0, 0.12, 0.62, 1])
  })

  test('extends the solid stop past the controls row by one medium inset', () => {
    expect(HERO_GRADIENT_OVERLAP).toBe(INDENTS.medium)
  })
})
