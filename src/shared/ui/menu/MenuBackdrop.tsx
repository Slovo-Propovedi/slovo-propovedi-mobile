import { type ReactNode } from 'react'
import { Pressable, type StyleProp, StyleSheet, type ViewStyle } from 'react-native'
import Animated, { type AnimatedStyle } from 'react-native-reanimated'
import { hapticLight } from '../../lib/haptics'
import { COLORS } from '../theme/colors'
import { anchoredDropdownStyles } from './anchoredDropdownStyles'

const DIM_LAYER_TEST_ID = 'anchored-dropdown-dim'

/**
 * Full-screen modal backdrop: a transparent pressable handling press-in haptic
 * and close, an animated black dim layer fading to 25% over it, and the menu
 * surface stacked above both.
 * @param props - Backdrop children, dim style, interactivity gate and close.
 * @param props.children - The menu surface rendered above the dim layer.
 * @param props.dimStyle - Animated opacity style of the dim layer.
 * @param props.isInteractive - False while closing, disabling the pressable.
 * @param props.onClose - Guarded close trigger fired by a backdrop press.
 * @param props.testID - Test id of the pressable backdrop.
 */
export const MenuBackdrop = ({
  children,
  dimStyle,
  isInteractive,
  onClose,
  testID,
}: {
  children: ReactNode
  dimStyle: StyleProp<AnimatedStyle<ViewStyle>>
  isInteractive: boolean
  onClose: () => void
  testID?: string
}) => (
  <Pressable
    tabIndex={-1}
    testID={testID}
    onPress={onClose}
    onPressIn={hapticLight}
    style={anchoredDropdownStyles.backdrop}
    pointerEvents={isInteractive ? 'auto' : 'none'}
  >
    <Animated.View pointerEvents='none' testID={DIM_LAYER_TEST_ID} style={[styles.dim, dimStyle]} />
    {children}
  </Pressable>
)

const styles = StyleSheet.create({
  dim: {
    backgroundColor: COLORS.black,
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
})
