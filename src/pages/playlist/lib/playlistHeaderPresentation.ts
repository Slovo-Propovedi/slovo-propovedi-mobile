import { type StatusBarStyle } from 'expo-status-bar'
import { type ArtworkPaletteResult } from './useArtworkPalette'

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
): { headerIconColor: string; statusBarStyle: StatusBarStyle } => ({
  headerIconColor: palette.colors.text,
  statusBarStyle: palette.colors.isDark ? 'light' : 'dark',
})
