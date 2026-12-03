import { type PlaylistData } from 'entities/playlist'
import { COLORS } from 'shared/ui/theme'
import { type ArtworkPaletteColors, derivePaletteColors } from './paletteColors'

export interface ArtworkPaletteResult {
  bottomColor: string
  colors: ArtworkPaletteColors
  primaryColor: string
}

/**
 * Resolves the playlist palette from the server-computed cover colors.
 *
 * The backend owns color extraction, so this is a pure mapping: the cover's
 * bottom color paints the page, its primary color is available for surfaces
 * that need the whole-image color, and both fall back to the brand orange when
 * the playlist has no cover or the server has not computed a color yet (items
 * without a cover always use the branded placeholder artwork).
 * @param cover - Nested cover from `PlaylistData`, or null/undefined without one.
 */
export const useArtworkPalette = (cover: PlaylistData['cover']): ArtworkPaletteResult => {
  const bottomColor = cover?.bottomColor ?? COLORS.primary
  const primaryColor = cover?.primaryColor ?? COLORS.primary

  return { bottomColor, colors: derivePaletteColors(bottomColor), primaryColor }
}
