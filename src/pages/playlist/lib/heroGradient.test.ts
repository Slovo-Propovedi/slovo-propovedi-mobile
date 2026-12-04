import { INDENTS, withAlpha } from 'shared/ui/theme'
import {
  getHeroGradientColors,
  HERO_GRADIENT_LOCATIONS,
  HERO_GRADIENT_OVERLAP,
} from './heroGradient'

const PAGE_COLOR = '#abcdef'

describe('getHeroGradientColors', () => {
  test('starts on the solid page color for a few pixels', () => {
    const stops = getHeroGradientColors(PAGE_COLOR)

    expect(stops[0]).toBe(PAGE_COLOR)
    expect(stops[1]).toBe(PAGE_COLOR)
  })

  test('fades the same page color uniformly to full transparency', () => {
    expect(getHeroGradientColors(PAGE_COLOR)).toEqual([
      PAGE_COLOR,
      PAGE_COLOR,
      withAlpha(PAGE_COLOR, 0),
    ])
  })

  test('builds every stop from the page color, with no cover primary', () => {
    const serverPrimary = '#0000ff'
    const stops = getHeroGradientColors(PAGE_COLOR)

    expect(stops).not.toContain(serverPrimary)
    expect(stops[0]).toBe(stops[1])
    expect(stops[2]).toBe(withAlpha(PAGE_COLOR, 0))
  })

  test('holds the solid page color for a few pixels before the fade', () => {
    expect(HERO_GRADIENT_LOCATIONS).toEqual([0, 0.06, 1])
  })

  test('extends the solid stop past the controls row by one medium inset', () => {
    expect(HERO_GRADIENT_OVERLAP).toBe(INDENTS.medium)
  })
})
