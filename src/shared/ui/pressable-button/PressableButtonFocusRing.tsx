import { FocusRing, type FocusRingVariant } from '../focus-ring/FocusRing'
import { getFocusRingRadius } from '../focus-ring/focusRing.lib'

/**
 * Focus-ring overlay of a PressableButton; it fills the control bounds.
 * @param props - Overlay props.
 * @param props.style - Host style; its border radius shapes the ring.
 * @param props.variant - Accent or contrast ring.
 */
export const PressableButtonFocusRing = ({
  style,
  variant,
}: {
  style: unknown
  variant?: FocusRingVariant
}) => {
  const radius = getFocusRingRadius(style)
  return <FocusRing radius={radius} variant={variant} />
}
