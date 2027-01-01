import { type StyleProp, StyleSheet, type ViewStyle } from 'react-native'
import Animated, { type AnimatedStyle } from 'react-native-reanimated'

const TEST_ID = 'anchored-dropdown-touch-glow'
// Uniform soft haze, no hot center (user ref: iOS): a low plateau with a long,
// gentle tail. `closest-side` ends the ramp exactly at the element's edge
// midpoint (alpha 0 there, corners already zero), so the square boundary never
// cuts the falloff into a visible sharp rim.
const GLOW_GRADIENT =
  'radial-gradient(circle closest-side at center, rgba(255, 255, 255, 0.16) 0%, rgba(255, 255, 255, 0.13) 40%, rgba(255, 255, 255, 0.09) 65%, rgba(255, 255, 255, 0.04) 85%, rgba(255, 255, 255, 0) 100%)'

export interface MenuTouchGlowProps {
  /** Glow diameter in px (menu width × ratio). */
  size: number
  /** Animated opacity and touch-position transform. */
  style: StyleProp<AnimatedStyle<ViewStyle>>
}

/**
 * Soft white haze under the finger while the menu is dragged: wider than the
 * menu itself (menu width × ratio) so the clipped visible part is an even
 * full-width wash rather than a dot. Purely visual — it never captures touches
 * and is driven by shared values.
 * @param props - Diameter and animated style from the menu kernel.
 * @param props.size - Glow diameter in px (menu width × ratio).
 * @param props.style - Animated opacity and touch-position transform.
 */
export const MenuTouchGlow = ({ size, style }: MenuTouchGlowProps) => (
  <Animated.View
    testID={TEST_ID}
    pointerEvents='none'
    style={[styles.glow, { width: size }, style]}
  />
)

const styles = StyleSheet.create({
  glow: {
    aspectRatio: 1,
    backgroundImage: GLOW_GRADIENT,
    borderRadius: 999,
    left: 0,
    position: 'absolute',
    top: 0,
    zIndex: 1,
  },
})
