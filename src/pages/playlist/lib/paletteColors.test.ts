import { isBrandColor } from 'shared/brand'
import { derivePaletteColors, deriveTileColor } from './paletteColors'

const hueOf = (hex: string): number => {
  const [red, green, blue] = [1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16) / 255)
  const max = Math.max(red, green, blue)
  const min = Math.min(red, green, blue)
  const delta = max - min

  if (delta === 0) return 0

  const hue =
    max === red
      ? ((green - blue) / delta) % 6
      : max === green
        ? (blue - red) / delta + 2
        : (red - green) / delta + 4

  return (hue * 60 + 360) % 360
}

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

describe('deriveTileColor', () => {
  test('builds a light pastel of the primary hue for a light dominant color', () => {
    const tile = deriveTileColor('#f16031', '#ffffff')

    expect(tile).toBe('#eadcd7')
    expect(derivePaletteColors(tile).isDark).toBe(false)
  })

  test('builds a dark tile of the primary hue for a dark dominant color', () => {
    const tile = deriveTileColor('#f16031', '#000000')

    expect(tile).toBe('#492f27')
    expect(derivePaletteColors(tile).isDark).toBe(true)
  })

  test('keeps the primary hue and desaturates the tile', () => {
    const primaryHue = hueOf('#3366cc')

    for (const dominant of ['#ffffff', '#000000']) {
      const tile = deriveTileColor('#3366cc', dominant)

      expect(Math.abs(hueOf(tile) - primaryHue)).toBeLessThan(2)
      expect(tile).toBe(dominant === '#ffffff' ? '#dadee7' : '#2c3444')
    }
  })

  test('flips at the same light/dark threshold as the palette text', () => {
    // #d9d9d9 (L≈0.694) is dark; #dcdcdc (L≈0.716) is light.
    expect(deriveTileColor('#f16031', '#d9d9d9')).toBe('#492f27')
    expect(deriveTileColor('#f16031', '#dcdcdc')).toBe('#eadcd7')
  })

  test('falls back to the old translucent primary when the primary is unparseable', () => {
    expect(deriveTileColor('rgb(241, 96, 49)', '#ffffff')).toBe('rgba(241, 96, 49, 0.12)')
  })

  test('treats an unparseable dominant color as dark', () => {
    expect(deriveTileColor('#f16031', 'PlatformColor(primary)')).toBe('#492f27')
  })
})
