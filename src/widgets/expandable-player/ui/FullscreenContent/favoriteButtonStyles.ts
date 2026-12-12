import { StyleSheet } from 'react-native'
import { getGlassFill } from 'shared/ui/glass/glass'
import { INDENTS, MIN_TOUCH_TARGET, PLAYER_SIZES, RADIUSES, withAlpha } from 'shared/ui/theme'

// Clearly visible translucent white, one step below the active playlist toggle
// (the glass fill at alpha 0.75) and far above a bare backdrop: the standard
// glass-chip look on the dark fullscreen surface, per the reference screenshot.
const FAVORITE_CIRCLE_ALPHA = 0.5

/**
 * Favorites cluster of the fullscreen player: the ♥ and ＋ buttons share one
 * translucent circle (sized to the 48dp touch target) and the uniform secondary
 * glyph size, so the cover row and the compact queue row render identically.
 */
export const favoriteButtonStyles = StyleSheet.create({
  circle: {
    backgroundColor: withAlpha(getGlassFill(true), FAVORITE_CIRCLE_ALPHA),
    borderRadius: RADIUSES.round,
    height: MIN_TOUCH_TARGET,
    width: MIN_TOUCH_TARGET,
  },
  cluster: {
    alignItems: 'center',
    columnGap: INDENTS.lowest,
    flexDirection: 'row',
  },
  icon: {
    fontSize: PLAYER_SIZES.fullscreenSecondaryIconSize,
  },
})
