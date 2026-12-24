import { StyleSheet, View } from 'react-native'
import { FocusRing } from '../focus-ring/FocusRing'
import { getFocusRingRadius } from '../focus-ring/focusRing.lib'

/**
 * Gutter-inset focus-ring overlay of a full-bleed list row.
 * @param props - Overlay props.
 * @param props.gutter - Horizontal inset from the row box edges.
 * @param props.radiusSource - Row style whose radius shapes the ring.
 */
export const ListRowFocusRing = ({
  gutter,
  radiusSource,
}: {
  gutter: number
  radiusSource: unknown
}) => (
  <View pointerEvents='none' style={[styles.frame, { left: gutter, right: gutter }]}>
    <FocusRing radius={getFocusRingRadius(radiusSource)} />
  </View>
)

const styles = StyleSheet.create({
  frame: {
    bottom: 0,
    position: 'absolute',
    top: 0,
    zIndex: 1,
  },
})
