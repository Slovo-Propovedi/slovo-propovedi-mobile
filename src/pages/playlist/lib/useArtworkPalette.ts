import { type PlaylistData } from 'entities/playlist'
import { COLORS } from 'shared/ui/theme'
import { type ArtworkPaletteColors, derivePaletteColors } from './paletteColors'

export interface ArtworkPaletteResult {
  bottomColor: string
  colors: ArtworkPaletteColors
}

/**
 * Resolves the playlist palette from the server-computed cover colors.
 *
 * The backend owns color extraction, so this is a pure mapping: the cover's
 * bottom color paints the page and continues upward through the hero gradient,
 * and it falls back to the brand orange when the playlist has no cover or the
 * server has not computed a color yet (items without a cover always use the
 * branded placeholder artwork). The cover's primary color is deliberately not
 * part of the palette: nothing on the playlist screen uses it.
 * @param cover - Nested cover from `PlaylistData`, or null/undefined without one.
 */
export const useArtworkPalette = (cover: PlaylistData['cover']): ArtworkPaletteResult => {
  const bottomColor = cover?.bottomColor ?? COLORS.primary

  return { bottomColor, colors: derivePaletteColors(bottomColor) }
}
