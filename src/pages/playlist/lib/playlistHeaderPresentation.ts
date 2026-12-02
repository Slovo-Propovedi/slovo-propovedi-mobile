import { type StatusBarStyle } from 'expo-status-bar'
import { type ArtworkPaletteResult } from './useArtworkPalette'

interface HeaderPresentation {
  statusBarStyle: StatusBarStyle
}

/**
 * Status-bar style for the currently rendered background: light content on a
 * dark artwork palette and vice versa. The pre-palette dark base therefore reads
 * light even in a light theme, matching the no-flash contract. Header icons are
 * owned by the glass recipe (theme text), not by the artwork palette.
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
