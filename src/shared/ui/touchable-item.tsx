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
  focusRingDisabled?: boolean
  focusRingVariant?: FocusRingVariant
  nextFocusUp?: number
  noDisabledBackground?: boolean
  onBlur?: () => void
  onFocus?: () => void
  onPress: (event: GestureResponderEvent) => void
  style?: StyleProp<ViewStyle>
  tabIndex?: -1 | 0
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
      focusRingDisabled = false,
      focusRingVariant,
      nextFocusUp,
      noDisabledBackground = false,
      onBlur,
      onFocus,
      onPress,
      style,
      tabIndex,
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
        onBlur={onBlur}
        onPress={onPress}
        onFocus={onFocus}
        disabled={disabled}
        tabIndex={tabIndex}
        style={buttonStyles}
        nextFocusUp={nextFocusUp}
        focusRingVariant={focusRingVariant}
        focusRingDisabled={focusRingDisabled}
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
