import { StyleSheet } from 'react-native'
import { PLAYER_SIZES } from 'shared/ui/theme'

// Deliberately faint favorites chip: the ♥/＋ cluster shares one circle per
// button (the chip recipe itself lives in shared PlayerControlChip).
// A tight 6dp step still reads as two separate 31dp circles at the 0.25 fill.
const FAVORITE_CLUSTER_GAP = 6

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
  },
})
