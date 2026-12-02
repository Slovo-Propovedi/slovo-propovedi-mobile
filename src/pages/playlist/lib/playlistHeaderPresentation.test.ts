import { COLORS } from 'shared/ui/theme'
import { derivePaletteColors } from './paletteColors'
import {
  getPlaylistHeaderPresentation,
  getThemeHeaderPresentation,
} from './playlistHeaderPresentation'

const DARK_PALETTE = {
  colors: {
    isDark: true,
    separator: 'rgba(255, 255, 255, 0.2)',
    text: '#ffffff',
    textMuted: 'rgba(255, 255, 255, 0.75)',
  },
  dominant: '#123456',
}
const LIGHT_PALETTE = {
  colors: {
    isDark: false,
    separator: 'rgba(26, 26, 26, 0.2)',
    text: '#1a1a1a',
    textMuted: 'rgba(26, 26, 26, 0.75)',
  },
  dominant: '#f0f0f0',
}
const BRAND_PALETTE = {
  colors: derivePaletteColors(COLORS.primary),
  dominant: COLORS.primary,
}

describe('getPlaylistHeaderPresentation', () => {
  test('uses light status-bar content on a dark artwork', () => {
    expect(getPlaylistHeaderPresentation(DARK_PALETTE)).toEqual({ statusBarStyle: 'light' })
  })

  test('uses dark status-bar content on a light artwork', () => {
    expect(getPlaylistHeaderPresentation(LIGHT_PALETTE)).toEqual({ statusBarStyle: 'dark' })
  })

  test('keeps the loading/not-found screen on the theme status bar', () => {
    expect(getThemeHeaderPresentation(true)).toEqual({ statusBarStyle: 'dark' })
    expect(getThemeHeaderPresentation(false)).toEqual({ statusBarStyle: 'light' })
  })

  test('keeps light content on the dark pre-palette and brand backgrounds', () => {
    const pendingPalette = {
      colors: derivePaletteColors(COLORS.black),
      dominant: COLORS.black,
    }

    expect(getPlaylistHeaderPresentation(pendingPalette)).toEqual({ statusBarStyle: 'light' })
    expect(getPlaylistHeaderPresentation(BRAND_PALETTE)).toEqual({ statusBarStyle: 'light' })
  })
})
