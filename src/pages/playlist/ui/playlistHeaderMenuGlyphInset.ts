import { PLAYLIST_DOTS_ICON_SIZE } from 'entities/track-list'
import { getDotsGlyphInset } from 'shared/ui/menu'

// Distance from the header menu button's right edge to its visible dots ink:
// the MCI glyph is centred in the 48px touch-target button plus its right
// side-bearing.
export const PLAYLIST_HEADER_MENU_GLYPH_INSET = getDotsGlyphInset(PLAYLIST_DOTS_ICON_SIZE)
