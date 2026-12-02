import { type StatusBarStyle } from 'expo-status-bar'
import { COLORS, type ThemeColors } from 'shared/ui/theme'
import { type ArtworkPaletteResult } from './useArtworkPalette'

interface HeaderPresentation {
  headerIconColor: string
  statusBarStyle: StatusBarStyle
}

/**
 * Status-bar style and header-icon tint for the currently rendered background.
 *
 * The palette is always resolved: dark backgrounds get light content and vice
 * versa, and icons use the palette's contrast text. The pre-palette dark base
 * therefore reads light even in a light theme, matching the no-flash contract.
 * @param palette - Resolved artwork palette (or the dark/brand fallback).
 */
export const getPlaylistHeaderPresentation = (
  palette: ArtworkPaletteResult,
): HeaderPresentation => ({
  headerIconColor: palette.colors.text,
  statusBarStyle: palette.colors.isDark ? 'light' : 'dark',
})

/**
 * Presentation for the loading/not-found screen, which still paints the theme
 * background rather than the artwork palette. It keeps the pre-redesign theme
 * behaviour, so the status bar stays visible on a white/black loading screen.
 * @param isLight - Whether the active theme is light.
 * @param theme - Active theme colors.
 */
export const getThemeHeaderPresentation = (
  isLight: boolean,
  theme: ThemeColors,
): HeaderPresentation => ({
  headerIconColor: isLight ? theme.text : COLORS.white,
  statusBarStyle: isLight ? 'dark' : 'light',
})
