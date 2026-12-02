import { type StatusBarStyle } from 'expo-status-bar'
import { COLORS, type ThemeColors } from 'shared/ui/theme'
import { type ArtworkPaletteResult } from './useArtworkPalette'

/**
 * Status-bar style and header-icon tint for the currently rendered background.
 *
 * A resolved palette wins: dark backgrounds get light content and vice versa,
 * and icons use the palette's contrast text. Without a palette the screen keeps
 * the theme behaviour it had before the palette existed.
 * @param palette - Artwork palette, or empty while it is being resolved.
 * @param isLight - Whether the active theme is light.
 * @param theme - Active theme colors.
 */
export const getPlaylistHeaderPresentation = (
  palette: ArtworkPaletteResult,
  isLight: boolean,
  theme: ThemeColors,
): { headerIconColor: string; statusBarStyle: StatusBarStyle } => ({
  headerIconColor: palette.colors ? palette.colors.text : isLight ? theme.text : COLORS.white,
  statusBarStyle: palette.colors
    ? palette.colors.isDark
      ? 'light'
      : 'dark'
    : isLight
      ? 'dark'
      : 'light',
})
