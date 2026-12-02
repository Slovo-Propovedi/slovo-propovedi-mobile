import { COLORS, DarkTheme, LightTheme } from 'shared/ui/theme'
import { getPlaylistHeaderPresentation } from './playlistHeaderPresentation'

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
const EMPTY_PALETTE = { colors: null, dominant: null }

describe('getPlaylistHeaderPresentation', () => {
  test('uses light status-bar content and palette text on a dark artwork', () => {
    expect(getPlaylistHeaderPresentation(DARK_PALETTE, false, DarkTheme)).toEqual({
      headerIconColor: '#ffffff',
      statusBarStyle: 'light',
    })
  })

  test('uses dark status-bar content and palette text on a light artwork', () => {
    expect(getPlaylistHeaderPresentation(LIGHT_PALETTE, false, DarkTheme)).toEqual({
      headerIconColor: '#1a1a1a',
      statusBarStyle: 'dark',
    })
  })

  test('falls back to the theme without a palette', () => {
    expect(getPlaylistHeaderPresentation(EMPTY_PALETTE, true, LightTheme)).toEqual({
      headerIconColor: LightTheme.text,
      statusBarStyle: 'dark',
    })
    expect(getPlaylistHeaderPresentation(EMPTY_PALETTE, false, DarkTheme)).toEqual({
      headerIconColor: COLORS.white,
      statusBarStyle: 'light',
    })
  })
})
