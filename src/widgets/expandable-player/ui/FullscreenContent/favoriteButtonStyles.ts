import { StyleSheet } from 'react-native'
import { INDENTS, PLAYER_SIZES } from 'shared/ui/theme'

// Deliberately faint favorites chip: the ♥/＋ cluster shares one circle per
// button (the chip recipe itself lives in shared PlayerControlChip).
// The repository's lowest step between the two buttons.
const FAVORITE_CLUSTER_GAP = INDENTS.lowest

// The Ionicons heart/plus glyphs sit slightly high inside the circle (the font
// metrics, not the layout): one dp down looks optically centred. The plus uses
// the same font and reads the same, so one shared nudge keeps both symmetric.
const ICON_OPTICAL_TOP_NUDGE = 1

/**
 * The ♥ and ＋ buttons share the uniform secondary glyph size, so the cover row
 * and the compact queue row render identically.
 */
export const favoriteButtonStyles = StyleSheet.create({
  cluster: {
    alignItems: 'center',
    columnGap: FAVORITE_CLUSTER_GAP,
    flexDirection: 'row',
  },
  icon: {
    fontSize: PLAYER_SIZES.fullscreenSecondaryIconSize,
    marginTop: ICON_OPTICAL_TOP_NUDGE,
  },
})
