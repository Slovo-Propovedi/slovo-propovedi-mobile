import { type ReactNode, type RefObject, useRef } from 'react'
import {
  type Insets,
  type StyleProp,
  StyleSheet,
  type ViewInstance,
  type ViewStyle,
} from 'react-native'
import Animated from 'react-native-reanimated'
import { useMergedRef } from '../../lib/hooks/useMergedRef'
import { type DpadFocusTarget } from '../../lib/tv'
import { IconButton } from '../icon-button'
import { useMenuTriggerFade } from './useMenuTriggerFade'

/**
 * Menu trigger of the one-surface menu model: its backdrop is a single
 * transparent surface with only the icon on it (no solid circle, no glass
 * chip). The glass appears solely as the menu bubble growing out of the
 * button, so button and bubble are one continuous surface in two states. While
 * the menu is open the icon dissolves under the bubble and reappears as the
 * bubble shrinks back into it.
 * @param props - Trigger configuration.
 * @param props.accessibilityLabel - Screen-reader name of the button.
 * @param props.Icon - Glyph rendered on the transparent backdrop.
 * @param props.buttonRef - Ref to the trigger box (anchor measurement, focus return).
 * @param props.dpadFocus - TV: focus routes and registration ref of the button.
 * @param props.hitSlop - Touch target expansion around the icon box.
 * @param props.isOpen - Whether the menu is open (drives trigger fade).
 * @param props.onPress - Opens the menu.
 * @param props.style - Trigger box size/layout (the backdrop itself stays transparent).
 */
export const MenuTrigger = ({
  accessibilityLabel,
  buttonRef,
  dpadFocus,
  hitSlop,
  Icon,
  isOpen,
  onPress,
  style,
}: {
  accessibilityLabel: string
  /** Ref to the trigger box: the menu anchor and TV focus-return target. */
  buttonRef?: RefObject<null | ViewInstance>
  /** Native D-pad gate props of the trigger (focusable/nextFocus/ref). */
  dpadFocus?: DpadFocusTarget
  /** Touch target expansion around the icon box. */
  hitSlop?: Insets | number
  Icon: ReactNode
  isOpen: boolean
  onPress: () => void
  /** Trigger box size/layout; the backdrop never paints a background. */
  style?: StyleProp<ViewStyle>
}) => {
  const fallbackRef = useRef<ViewInstance>(null)
  const targetRef = buttonRef ?? fallbackRef
  const { ref: focusRef, ...focusProps } = dpadFocus ?? {}
  const setButtonRef = useMergedRef<ViewInstance>(targetRef, focusRef ?? targetRef)
  const fadeStyle = useMenuTriggerFade(isOpen)

  return (
    <Animated.View style={fadeStyle}>
      <IconButton
        ref={setButtonRef}
        {...focusProps}
        Icon={Icon}
        onPress={onPress}
        hitSlop={hitSlop}
        disablePressVisual
        style={[styles.backdrop, style]}
        accessibilityLabel={accessibilityLabel}
      />
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  // Explicit transparent backdrop: the button state floats the icon alone and
  // the glass lives only in the menu bubble that grows from this rect.
  backdrop: {
    backgroundColor: 'transparent',
  },
})
