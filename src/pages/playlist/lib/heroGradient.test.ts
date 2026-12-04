import { withAlpha } from 'shared/ui/theme'
import {
  getHeroGradientColors,
  HERO_GRADIENT_END,
  HERO_GRADIENT_FADE_HEIGHT,
  HERO_GRADIENT_LOCATIONS,
  HERO_GRADIENT_START,
} from './heroGradient'

const PAGE_COLOR = '#abcdef'

describe('getHeroGradientColors', () => {
  test('starts fully transparent over the blurred artwork', () => {
    expect(getHeroGradientColors(PAGE_COLOR)[0]).toBe(withAlpha(PAGE_COLOR, 0))
  })

  test('reaches the solid page color exactly at the cover seam', () => {
    expect(getHeroGradientColors(PAGE_COLOR)).toEqual([withAlpha(PAGE_COLOR, 0), PAGE_COLOR])
  })

  test('builds every stop from the page color, with no cover primary', () => {
    const serverPrimary = '#0000ff'

    expect(getHeroGradientColors(PAGE_COLOR)).not.toContain(serverPrimary)
  })
})

describe('hero fade geometry', () => {
  test('spreads the ramp across the whole band with no flat stops', () => {
    expect(HERO_GRADIENT_LOCATIONS).toEqual([0, 1])
  })

  test('ramps transparent → solid from the top of the band to the seam', () => {
    expect(HERO_GRADIENT_START).toEqual({ x: 0.5, y: 0 })
    expect(HERO_GRADIENT_END).toEqual({ x: 0.5, y: 1 })
    expect(HERO_GRADIENT_LOCATIONS[0]).toBe(0)
    expect(HERO_GRADIENT_LOCATIONS.at(-1)).toBe(1)
  })

  test('fades inside the artwork over a fixed 80–120 dp overlap', () => {
    expect(HERO_GRADIENT_FADE_HEIGHT).toBeGreaterThanOrEqual(80)
    expect(HERO_GRADIENT_FADE_HEIGHT).toBeLessThanOrEqual(120)
  })
})
