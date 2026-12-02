import { type ImageColorsResult } from 'react-native-image-colors'
import { derivePaletteColors, isBrandColor, pickDominantColor } from './paletteColors'

const FALLBACK = '#f16031'

type AndroidResult = Extract<ImageColorsResult, { platform: 'android' }>
type IosResult = Extract<ImageColorsResult, { platform: 'ios' }>
type WebResult = Extract<ImageColorsResult, { platform: 'web' }>

const buildAndroidResult = (dominant: string): AndroidResult => ({
  average: '#000000',
  darkMuted: '#000000',
  darkVibrant: '#000000',
  dominant,
  lightMuted: '#000000',
  lightVibrant: '#000000',
  muted: '#000000',
  platform: 'android',
  vibrant: '#000000',
})

const buildIosResult = (primary: string): IosResult => ({
  background: '#000000',
  detail: '#000000',
  platform: 'ios',
  primary,
  quality: 'low',
  secondary: '#000000',
})

const buildWebResult = (dominant: string): WebResult => ({
  darkMuted: '#000000',
  darkVibrant: '#000000',
  dominant,
  lightMuted: '#000000',
  lightVibrant: '#000000',
  muted: '#000000',
  platform: 'web',
  vibrant: '#000000',
})

describe('pickDominantColor', () => {
  test('uses dominant on android', () => {
    expect(pickDominantColor(buildAndroidResult('#112233'), FALLBACK)).toBe('#112233')
  })

  test('uses dominant on web', () => {
    expect(pickDominantColor(buildWebResult('#445566'), FALLBACK)).toBe('#445566')
  })

  test('uses primary on ios', () => {
    expect(pickDominantColor(buildIosResult('#778899'), FALLBACK)).toBe('#778899')
  })

  test('falls back when the platform color is empty', () => {
    expect(pickDominantColor(buildAndroidResult(''), FALLBACK)).toBe(FALLBACK)
    expect(pickDominantColor(buildIosResult(''), FALLBACK)).toBe(FALLBACK)
    expect(pickDominantColor(buildWebResult(''), FALLBACK)).toBe(FALLBACK)
  })
})

describe('isBrandColor', () => {
  test('matches the brand orange case-insensitively', () => {
    expect(isBrandColor('#f16031')).toBe(true)
    expect(isBrandColor('#F16031')).toBe(true)
  })

  test('rejects any other dominant color', () => {
    expect(isBrandColor('#123456')).toBe(false)
  })
})

describe('derivePaletteColors', () => {
  test('picks near-white text for a dark dominant color', () => {
    expect(derivePaletteColors('#000000')).toEqual({
      isDark: true,
      separator: 'rgba(255, 255, 255, 0.2)',
      text: '#ffffff',
      textMuted: 'rgba(255, 255, 255, 0.75)',
    })
  })

  test('picks near-black text for a light dominant color', () => {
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

  test('keeps white text on typical artwork dominants', () => {
    for (const dominant of ['#ff9ecd', '#f7a8c4', '#f16031', '#487788', '#281000', '#b0b0b0'])
      expect(derivePaletteColors(dominant).text).toBe('#ffffff')
  })

  test('reserves dark text for clearly light or pastel dominants', () => {
    for (const dominant of ['#ffffff', '#f5f5f5', '#eeeeee'])
      expect(derivePaletteColors(dominant).text).toBe('#1a1a1a')
  })

  test('draws the dark-text boundary at the light end of the palette', () => {
    // #d9d9d9 (L≈0.694) keeps white; #dcdcdc (L≈0.716) flips to dark.
    expect(derivePaletteColors('#d9d9d9').text).toBe('#ffffff')
    expect(derivePaletteColors('#dcdcdc').text).toBe('#1a1a1a')
  })

  test('keeps deriving contrast from the raw dominant under the uniform page scrim', () => {
    // The shared DarkScrim darkens every background plane by the same alpha and
    // sits under the text; it never enters the derivation, so the 0.7 boundary
    // above still keys off the raw artwork color.
    expect(derivePaletteColors('#d9d9d9').text).toBe('#ffffff')
    expect(derivePaletteColors('#dcdcdc').text).toBe('#1a1a1a')
  })
})
