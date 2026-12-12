import { StyleSheet } from 'react-native'
import { INDENTS, PLAYER_SIZES } from 'shared/ui/theme'

// Deliberately faint favorites chip: the ♥/＋ cluster shares one circle per
// button (the chip recipe itself lives in shared PlayerControlChip).
const FAVORITE_CLUSTER_GAP = INDENTS.low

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
