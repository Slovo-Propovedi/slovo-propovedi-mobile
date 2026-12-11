import { type PlaylistData } from 'entities/playlist'
import { BRAND_COLOR } from 'shared/brand'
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
 * and it falls back to the static brand orange (`BRAND_COLOR`) when the playlist
 * has no cover or the server has not computed a color yet (items without a cover
 * always use the branded placeholder artwork). The fallback is static on purpose:
 * it must keep matching the branded placeholder artwork even when Material You
 * overrides `COLORS.primary` at runtime. The cover's primary color is deliberately
 * not part of the palette: nothing on the playlist screen uses it.
 * @param cover - Nested cover from `PlaylistData`, or null/undefined without one.
 */
export const useArtworkPalette = (cover: PlaylistData['cover']): ArtworkPaletteResult => {
  const bottomColor = cover?.bottomColor ?? BRAND_COLOR

  return { bottomColor, colors: derivePaletteColors(bottomColor) }
}
