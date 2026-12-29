import { isBrandColor } from 'shared/brand'
import { LightTheme } from 'shared/ui/theme'
import { derivePaletteColors, deriveTileTextColor } from './paletteColors'

describe('isBrandColor', () => {
  test('matches the brand orange case-insensitively', () => {
    expect(isBrandColor('#f16031')).toBe(true)
    expect(isBrandColor('#F16031')).toBe(true)
  })

  test('rejects any other background color', () => {
    expect(isBrandColor('#123456')).toBe(false)
  })

  test('tolerates a small quantization shift around the brand orange', () => {
    expect(isBrandColor('#e85b2d')).toBe(true)
    expect(isBrandColor('#c04a20')).toBe(false)
  })
})

describe('derivePaletteColors', () => {
  test('picks near-white text for a dark background', () => {
    expect(derivePaletteColors('#000000')).toEqual({
      isDark: true,
      separator: 'rgba(255, 255, 255, 0.2)',
      text: '#ffffff',
      textMuted: 'rgba(255, 255, 255, 0.75)',
    })
  })

  test('picks near-black text for a light background', () => {
    expect(derivePaletteColors('#ffffff')).toEqual({
      isDark: false,
      separator: 'rgba(26, 26, 26, 0.2)',
      text: '#1a1a1a',
      textMuted: 'rgba(26, 26, 26, 0.75)',
    })
  })

  test('treats the brand color as dark', () => {
    const colors = derivePaletteColors('#f16031')

    expect(colors.isDark).toBe(true)
    expect(colors.text).toBe('#ffffff')
  })

  test('keeps white text on typical artwork colors', () => {
    for (const color of ['#ff9ecd', '#f7a8c4', '#f16031', '#487788', '#281000', '#b0b0b0'])
      expect(derivePaletteColors(color).text).toBe('#ffffff')
  })

  test('reserves dark text for clearly light or pastel backgrounds', () => {
    for (const color of ['#ffffff', '#f5f5f5', '#eeeeee'])
      expect(derivePaletteColors(color).text).toBe('#1a1a1a')
  })

  test('draws the dark-text boundary at the light end of the palette', () => {
    // #d9d9d9 (L≈0.694) keeps white; #dcdcdc (L≈0.716) flips to dark.
    expect(derivePaletteColors('#d9d9d9').text).toBe('#ffffff')
    expect(derivePaletteColors('#dcdcdc').text).toBe('#1a1a1a')
  })
})

describe('deriveTileTextColor', () => {
  const TILE_ALPHA = 0.18

  test('keeps white text on the brown primary tile over the light surface', () => {
    expect(deriveTileTextColor(LightTheme.primary, TILE_ALPHA, LightTheme.surface)).toBe(
      derivePaletteColors('#000000').text,
    )
  })

  test('picks dark text when the tinted tile itself is light', () => {
    expect(deriveTileTextColor('#ffffff', TILE_ALPHA, LightTheme.surface)).toBe(
      derivePaletteColors('#ffffff').text,
    )
  })

  test('falls back to white for unparseable colors', () => {
    expect(deriveTileTextColor('red', TILE_ALPHA, LightTheme.surface)).toBe(
      derivePaletteColors('#000000').text,
    )
    expect(deriveTileTextColor(LightTheme.primary, TILE_ALPHA, 'red')).toBe(
      derivePaletteColors('#000000').text,
    )
  })
})
