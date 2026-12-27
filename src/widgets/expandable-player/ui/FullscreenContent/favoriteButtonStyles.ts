import { StyleSheet } from 'react-native'
import { MIN_TOUCH_TARGET, PLAYER_SIZES } from 'shared/ui/theme'

// Deliberately faint favorites chip: the ♥/＋ cluster shares one circle per
// button (the chip recipe itself lives in shared PlayerControlChip).
// The Ionicons heart/plus glyphs sit slightly high inside the circle (the font
// metrics, not the layout): one dp down looks optically centred. The plus uses
// the same font and reads the same, so one shared nudge keeps both symmetric.
const ICON_OPTICAL_TOP_NUDGE = 1

// The visible 31dp chips sit inside 48dp touch boxes (8.5dp padding per side),
// so a row gap cannot tighten the ink — the boxes must overlap. 3dp of overlap
// puts the visible circles 14dp apart (31 + 14 = 45dp between centres). Trade-off:
// the 3dp strip between the boxes belongs to the later-rendered button, but it
// lies between the two circle edges (each circle's centre is 22.5dp from the
// strip), so taps on a circle still hit their own button, and the 48dp minimum
// touch size is preserved.
const CHIP_TOUCH_OVERLAP = 3
/** Layout width of the two-button favorites cluster in the TrackInfoRow. */
export const FAVORITE_CLUSTER_WIDTH = 2 * MIN_TOUCH_TARGET - 2 * CHIP_TOUCH_OVERLAP

/**
 * The ♥ and ＋ buttons share the uniform secondary glyph size, so the cover row
 * and the compact queue row render identically.
 */
export const favoriteButtonStyles = StyleSheet.create({
  button: {
    marginHorizontal: -CHIP_TOUCH_OVERLAP / 2,
  },
  cluster: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  icon: {
    fontSize: PLAYER_SIZES.fullscreenSecondaryIconSize,
    marginTop: ICON_OPTICAL_TOP_NUDGE,
  },
})
