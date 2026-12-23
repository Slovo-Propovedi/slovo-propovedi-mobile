import { StyleSheet, View } from 'react-native'
import { FocusRing, type FocusRingVariant } from '../focus-ring/FocusRing'
import { getFocusRingRadius } from '../focus-ring/focusRing.lib'

/**
 * Focus-ring overlay of a PressableButton. Insetting only the horizontal edges
 * lets a full-bleed row mirror the inset ring of an inset row container.
 * @param props - Overlay props.
 * @param props.horizontalInset - Optional inset from the control's left/right edges.
 * @param props.style - Host style; its border radius shapes the ring.
 * @param props.variant - Accent or contrast ring.
 */
export const PressableButtonFocusRing = ({
  horizontalInset,
  style,
  variant,
}: {
  horizontalInset?: number
  style: unknown
  variant?: FocusRingVariant
}) => {
  const radius = getFocusRingRadius(style)
  if (horizontalInset === undefined) return <FocusRing radius={radius} variant={variant} />

  return (
    <View
      pointerEvents='none'
      style={[styles.inset, { left: horizontalInset, right: horizontalInset }]}
    >
      <FocusRing radius={radius} variant={variant} />
    </View>
  )
}

const styles = StyleSheet.create({
  inset: { bottom: 0, left: 0, position: 'absolute', right: 0, top: 0, zIndex: 1 },
})
