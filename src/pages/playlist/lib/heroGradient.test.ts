import { INDENTS, withAlpha } from 'shared/ui/theme'
import {
  getHeroGradientColors,
  HERO_GRADIENT_END,
  HERO_GRADIENT_LOCATIONS,
  HERO_GRADIENT_OVERLAP,
  HERO_GRADIENT_START,
} from './heroGradient'

const PAGE_COLOR = '#abcdef'

describe('getHeroGradientColors', () => {
  test('starts fully transparent over the blurred artwork', () => {
    expect(getHeroGradientColors(PAGE_COLOR)[0]).toBe(withAlpha(PAGE_COLOR, 0))
  })

  test('ends in the solid page color, held flat for the last few pixels', () => {
    expect(getHeroGradientColors(PAGE_COLOR)).toEqual([
      withAlpha(PAGE_COLOR, 0),
      PAGE_COLOR,
      PAGE_COLOR,
    ])
  })

  test('builds every stop from the page color, with no cover primary', () => {
    const serverPrimary = '#0000ff'

    expect(getHeroGradientColors(PAGE_COLOR)).not.toContain(serverPrimary)
  })

  test('ramps transparent → solid from the top of the layer to the bottom', () => {
    expect(HERO_GRADIENT_START).toEqual({ x: 0.5, y: 0 })
    expect(HERO_GRADIENT_END).toEqual({ x: 0.5, y: 1 })
    expect(HERO_GRADIENT_LOCATIONS[0]).toBe(0)
    expect(HERO_GRADIENT_LOCATIONS.at(-1)).toBe(1)
  })

  test('holds the solid page color only for the last few pixels', () => {
    const [, solidStart] = HERO_GRADIENT_LOCATIONS

    expect(solidStart).toBeGreaterThan(0.8)
    expect(solidStart).toBeLessThan(1)
  })

  test('extends the solid stop past the controls row by one medium inset', () => {
    expect(HERO_GRADIENT_OVERLAP).toBe(INDENTS.medium)
  })
})
