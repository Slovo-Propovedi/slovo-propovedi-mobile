import { View } from 'react-native'
import { type createStyles } from '../ExpandablePlayer/styles'

/**
 * Reserved layout row of the fullscreen transport. The single persistent
 * transport (`PersistentTransport`) owns the interactive trio and lands on
 * this row at fullscreen rest; this row only keeps the exact height and the
 * bottom gap so the controls block above keeps its geometry.
 * @param root0 - Row props.
 * @param root0.styles - Fullscreen player styles.
 */
export const PlayerControlsRow = ({ styles }: { styles: ReturnType<typeof createStyles> }) => (
  <View pointerEvents='none' style={styles.controlsRow}>
    <View style={styles.controlsRowSlot} testID='player-controls-row-slot' />
  </View>
)
