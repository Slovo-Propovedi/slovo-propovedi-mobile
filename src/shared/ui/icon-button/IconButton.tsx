import { forwardRef, type ReactNode } from 'react'
import { Platform, StyleSheet, type ViewInstance } from 'react-native'
import { PressableButton, type PressableButtonProps } from '../pressable-button/PressableButton'
import { MIN_TOUCH_TARGET } from '../theme/themed'
import { webNoFocusOutlineStyle } from '../webFocusOutline'

// Icon-only buttons must carry a mandatory accessibilityLabel and take their
// icon via the Icon prop (children are banned). testID is rejected at the type
// level: AGENTS.md Testing Guidelines require identifying elements by
// role/label/text, never by testID.
type IconButtonProps = {
  accessibilityLabel: string
  Icon: ReactNode
  testID?: never
} & Omit<PressableButtonProps, 'accessibilityLabel' | 'children' | 'testID'>

export const IconButton = forwardRef<ViewInstance, IconButtonProps>(
  ({ accessibilityLabel, Icon, style, ...rest }, ref) => (
    <PressableButton
      {...rest}
      ref={ref}
      accessibilityLabel={accessibilityLabel}
      style={({ focused, pressed }) => [
        styles.base,
        pressed && styles.pressed,
        typeof style === 'function' ? style({ focused, pressed }) : style,
        // Web: the host is a real DOM control; its default focus ring must not
        // stack on top of our own focus treatment.
        Platform.OS === 'web' && webNoFocusOutlineStyle,
      ]}
    >
      {Icon}
    </PressableButton>
  ),
)
IconButton.displayName = 'IconButton'

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: MIN_TOUCH_TARGET,
    minWidth: MIN_TOUCH_TARGET,
  },
  pressed: {
    opacity: 0.6,
  },
})
