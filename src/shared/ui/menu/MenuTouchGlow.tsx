import { type StyleProp, StyleSheet, type ViewStyle } from 'react-native'
import Animated, { type AnimatedStyle } from 'react-native-reanimated'
import { MENU_TOUCH_GLOW_SIZE } from './menuConstants'

const TEST_ID = 'anchored-dropdown-touch-glow'
const GLOW_RADIUS_PX = MENU_TOUCH_GLOW_SIZE / 2
const GLOW_GRADIENT = `radial-gradient(circle ${GLOW_RADIUS_PX}px at center, rgba(255, 255, 255, 0.32) 0%, rgba(255, 255, 255, 0.12) 45%, rgba(255, 255, 255, 0) 100%)`

/**
 * Soft white glow under the finger while the menu is dragged: a radial haze
 * several times wider than a fingertip, clipped by the rounded menu surface.
 * Purely visual — it never captures touches and is driven by shared values.
 * @param props - Animated style from the menu kernel.
 * @param props.style - Animated opacity and touch-position transform.
 */
export const MenuTouchGlow = ({ style }: { style: StyleProp<AnimatedStyle<ViewStyle>> }) => (
  <Animated.View testID={TEST_ID} pointerEvents='none' style={[styles.glow, style]} />
)

const styles = StyleSheet.create({
  glow: {
    backgroundImage: GLOW_GRADIENT,
    borderRadius: 999,
    height: MENU_TOUCH_GLOW_SIZE,
    left: 0,
    position: 'absolute',
    top: 0,
    width: MENU_TOUCH_GLOW_SIZE,
    zIndex: 1,
  },
})
