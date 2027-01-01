import { ENTYPO_DOTS_RIGHT_BEARING_EM, getGlyphContentInset } from 'shared/ui/menu'
import { INDENTS } from 'shared/ui/theme'
import { MENU_ICON_OPTICAL_SIZE } from './expandedControlsStyles'

// Distance from the fullscreen menu trigger button's right edge to its visible
// Entypo dots ink: the glyph is centred in the padded touch-target button plus
// the font's right side-bearing.
export const PLAYER_MENU_GLYPH_INSET = getGlyphContentInset({
  buttonWidth: MENU_ICON_OPTICAL_SIZE + 2 * INDENTS.low,
  glyphSize: MENU_ICON_OPTICAL_SIZE,
  rightBearingEm: ENTYPO_DOTS_RIGHT_BEARING_EM,
})
