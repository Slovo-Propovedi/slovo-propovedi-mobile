import { StyleSheet } from 'react-native'
import { COLORS, INDENTS, RADIUSES, withAlpha } from 'shared/ui/theme'

// Visual grabber at the top of the fullscreen header: a thin pill like the
// bottom-sheet handle (gorhom's default indicator is 32×4), widened to 48 for
// the player (the user asked for a wider bar) and tinted translucent white on
// the dark artwork backdrop.
const GRABBER_WIDTH = 48
export const GRABBER_HEIGHT = 4
export const GRABBER_TOP_OFFSET = INDENTS.low

export const grabberStyles = StyleSheet.create({
  grabber: {
    backgroundColor: withAlpha(COLORS.white, 0.5),
    borderRadius: RADIUSES.round,
    height: GRABBER_HEIGHT,
    width: GRABBER_WIDTH,
  },

  // Full-width host so the pill centres itself; purely visual (no handlers).
  grabberAnchor: {
    alignItems: 'center',
    left: 0,
    pointerEvents: 'none',
    position: 'absolute',
    right: 0,
    zIndex: 300,
  },
})
