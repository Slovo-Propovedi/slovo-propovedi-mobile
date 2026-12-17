import { forwardRef } from 'react'
import {
  type AccessibilityState,
  type GestureResponderEvent,
  type StyleProp,
  StyleSheet,
  type ViewInstance,
  type ViewStyle,
} from 'react-native'
import { type FocusRingVariant } from './focus-ring/FocusRing'
import { COLORS } from './theme/colors'
import { TouchableButton } from './touchable-button/TouchableButton'

export interface TouchableItemProps {
  accessibilityHint?: string
  accessibilityLabel?: string
  accessibilityState?: AccessibilityState
  children: React.ReactNode
  disabled?: boolean
  focusRingVariant?: FocusRingVariant
  nextFocusUp?: number
  noDisabledBackground?: boolean
  onFocus?: () => void
  onPress: (event: GestureResponderEvent) => void
  style?: StyleProp<ViewStyle>
  testID?: string
}

export const TouchableItem = forwardRef<ViewInstance, TouchableItemProps>(
  (
    {
      accessibilityHint,
      accessibilityLabel,
      accessibilityState,
      children,
      disabled = false,
      focusRingVariant,
      nextFocusUp,
      noDisabledBackground = false,
      onFocus,
      onPress,
      style,
      testID,
    },
    ref,
  ) => {
    const buttonStyles: StyleProp<ViewStyle>[] = [styles.item]

    if (disabled && !noDisabledBackground) buttonStyles.push({ backgroundColor: COLORS.disabled })

    buttonStyles.push(style)

    return (
      <TouchableButton
        ref={ref}
        testID={testID}
        onPress={onPress}
        onFocus={onFocus}
        disabled={disabled}
        style={buttonStyles}
        nextFocusUp={nextFocusUp}
        focusRingVariant={focusRingVariant}
        accessibilityHint={accessibilityHint}
        accessibilityLabel={accessibilityLabel}
        accessibilityState={accessibilityState}
      >
        {children}
      </TouchableButton>
    )
  },
)

TouchableItem.displayName = 'TouchableItem'

const styles = StyleSheet.create({
  item: {
    width: '100%',
  },
})
