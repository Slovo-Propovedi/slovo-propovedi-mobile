import { getDotsGlyphInset } from 'shared/ui/menu'
import { PLAYLIST_DOTS_ICON_SIZE } from './playlistVariantStyles'
import { type TracksListItemVariant } from './types'

const DEFAULT_DOTS_ICON_SIZE = 20

/**
 * Dots glyph size of the row menu trigger for a row variant.
 * @param variant - Row visual variant (default or playlist dots size).
 * @returns Glyph size in px.
 */
export const getTracksListMenuDotsIconSize = (variant: TracksListItemVariant) =>
  variant === 'playlist' ? PLAYLIST_DOTS_ICON_SIZE : DEFAULT_DOTS_ICON_SIZE

/**
 * Distance from the row trigger button's right edge to its visible dots ink:
 * the glyph is centred in the padded IconButton (whose min width is the touch
 * target) and the MCI glyph carries its right side-bearing.
 * @param variant - Row visual variant (default or playlist dots size).
 * @returns Glyph right inset in px.
 */
export const getTracksListMenuGlyphInset = (variant: TracksListItemVariant) =>
  getDotsGlyphInset(getTracksListMenuDotsIconSize(variant))
