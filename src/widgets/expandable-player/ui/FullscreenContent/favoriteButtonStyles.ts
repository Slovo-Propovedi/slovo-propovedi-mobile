import { StyleSheet } from 'react-native'
import { INDENTS, PLAYER_SIZES } from 'shared/ui/theme'

// Deliberately faint favorites chip: the ♥/＋ cluster shares one circle per
// button (the chip recipe itself lives in shared PlayerControlChip).
// The repo's lowest step: 4dp still reads as two separate 31dp circles.
const FAVORITE_CLUSTER_GAP = INDENTS.lowest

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
