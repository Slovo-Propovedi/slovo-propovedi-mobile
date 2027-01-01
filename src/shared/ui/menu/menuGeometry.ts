import { MIN_TOUCH_TARGET } from '../theme/themed'
import { MENU_CONTENT_INSET } from './menuConstants'

// How far the primary-grid content extends past the divider ends on both
// sides: the grid's horizontal inset is MENU_CONTENT_INSET minus this outset.
// User ref: grid outset halved — content sticks out past the dividers by half.
export const MENU_GRID_OUTSET = 4

// Horizontal padding of the primary grid (and so the distance between the
// grid's outer edge and the menu surface edge): 20 − 4 = 16.
export const MENU_GRID_HORIZONTAL_PADDING = MENU_CONTENT_INSET - MENU_GRID_OUTSET

// Right side-bearings of the two dots glyphs in their icon fonts (em
// fractions): both glyphs are centred in their advance box, so the visible ink
// edge sits this much further in than the box edge.
export const MCI_DOTS_RIGHT_BEARING_EM = 85 / 512
export const ENTYPO_DOTS_RIGHT_BEARING_EM = 20 / 512

/**
 * Distance from an IconButton's right edge to the visible right edge of its
 * centred glyph: half the square touch target around the glyph plus the font's
 * right side-bearing. IconButton enforces MIN_TOUCH_TARGET as a minWidth, so a
 * narrower declared box still centres the glyph in that minimum.
 * @param params - Declared/effective button width, glyph size and font bearing.
 * @param params.buttonWidth - Button box width in px (declared or intrinsic).
 * @param params.glyphSize - Glyph font size in px.
 * @param params.rightBearingEm - Font right side-bearing in em (default 0).
 * @returns Inset in px from the button right edge to the visible glyph edge.
 */
export const getGlyphContentInset = ({
  buttonWidth,
  glyphSize,
  rightBearingEm = 0,
}: {
  buttonWidth: number
  glyphSize: number
  rightBearingEm?: number
}): number => (Math.max(buttonWidth, MIN_TOUCH_TARGET) - glyphSize) / 2 + rightBearingEm * glyphSize

/**
 * Glyph right inset for a trigger whose glyph is centred in the minimum square
 * IconButton touch target.
 * @param glyphSize - Glyph font size in px.
 * @param rightBearingEm - Font right side-bearing in em (default 0).
 * @returns Inset in px from the button right edge to the visible glyph edge.
 */
export const getTouchTargetGlyphInset = (glyphSize: number, rightBearingEm = 0) =>
  getGlyphContentInset({ buttonWidth: MIN_TOUCH_TARGET, glyphSize, rightBearingEm })

/**
 * Glyph right inset for a 48px target trigger carrying MaterialCommunityIcons
 * dots-horizontal: centred glyph plus the font's right side-bearing.
 * @param glyphSize - Dots glyph size in px.
 * @returns Inset in px from the button right edge to the visible dots edge.
 */
export const getDotsGlyphInset = (glyphSize: number) =>
  getTouchTargetGlyphInset(glyphSize, MCI_DOTS_RIGHT_BEARING_EM)
