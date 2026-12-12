import { StyleSheet } from 'react-native'
import { INDENTS, PLAYER_CHIP, PLAYER_SIZES, RADIUSES, withAlpha } from 'shared/ui/theme'

// Deliberately faint white (PLAYER_CHIP.favoriteAlpha): far below the active
// playlist toggle's fill (0.5). Both circles share the pure-white base, so the
// ordering is purely alpha: toggle 0.5 > favorites 0.25 > bare backdrop.
const FAVORITE_GLYPH_PADDING = 3
const FAVORITE_CIRCLE_SIZE = PLAYER_SIZES.fullscreenSecondaryIconSize + FAVORITE_GLYPH_PADDING * 2
// A clear step between the two circles, keeping them off each other's touch box.
const FAVORITE_CLUSTER_GAP = INDENTS.low

/**
 * The visible circle barely wraps the glyph. It is painted by an inner View,
 * while the IconButton around it keeps the 48dp touch target: the button's
 * enforced 48×48 minimum never shrinks, only the ink does.
 *
 * The ♥ and ＋ buttons share one translucent circle (glyph plus a small pad) and
 * the uniform secondary glyph size, so the cover row and the compact queue row
 * render identically.
 */
export const favoriteButtonStyles = StyleSheet.create({
  chip: {
    alignItems: 'center',
    backgroundColor: withAlpha(PLAYER_CHIP.white, PLAYER_CHIP.favoriteAlpha),
    borderRadius: RADIUSES.round,
    height: FAVORITE_CIRCLE_SIZE,
    justifyContent: 'center',
    width: FAVORITE_CIRCLE_SIZE,
  },
  cluster: {
    alignItems: 'center',
    columnGap: FAVORITE_CLUSTER_GAP,
    flexDirection: 'row',
  },
  icon: {
    fontSize: PLAYER_SIZES.fullscreenSecondaryIconSize,
  },
})
