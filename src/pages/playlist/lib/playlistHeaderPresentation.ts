import { type StatusBarStyle } from 'expo-status-bar'
import { type ArtworkPaletteResult } from './useArtworkPalette'

interface HeaderPresentation {
  statusBarStyle: StatusBarStyle
}

/**
 * Status-bar style for the currently rendered background: light content on a
 * dark artwork palette and vice versa. Without a cover the palette is the brand
 * orange, which reads light. Header icons are owned by the glass recipe (theme
 * text), not by the artwork palette.
 * @param palette - Resolved artwork palette (or the dark/brand fallback).
 */
export const getPlaylistHeaderPresentation = (
  palette: ArtworkPaletteResult,
): HeaderPresentation => ({
  statusBarStyle: palette.colors.isDark ? 'light' : 'dark',
})

/**
 * Status-bar style for the loading/not-found screen, which still paints the
 * theme background rather than the artwork palette. It keeps the pre-redesign
 * theme behaviour, so the status bar stays visible on a white/black loading
 * screen.
 * @param isLight - Whether the active theme is light.
 */
export const getThemeHeaderPresentation = (isLight: boolean): HeaderPresentation => ({
  statusBarStyle: isLight ? 'dark' : 'light',
})

/**
 * Status-bar style for the whole playlist screen: the theme on the status-only
 * screen, the artwork palette on the loaded playlist.
 * @param isStatusOnly - Whether the screen renders only the loading/not-found status.
 * @param isLight - Whether the active theme is light.
 * @param palette - Resolved artwork palette for the loaded playlist.
 */
export const getPlaylistScreenStatusBarStyle = (
  isStatusOnly: boolean,
  isLight: boolean,
  palette: ArtworkPaletteResult,
): StatusBarStyle =>
  (isStatusOnly ? getThemeHeaderPresentation(isLight) : getPlaylistHeaderPresentation(palette))
    .statusBarStyle
