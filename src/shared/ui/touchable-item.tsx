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
  focusable?: boolean
  focusRingDisabled?: boolean
  focusRingVariant?: FocusRingVariant
  hasTVPreferredFocus?: boolean
  nextFocusDown?: number
  nextFocusLeft?: number
  nextFocusRight?: number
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
      focusable,
      focusRingDisabled = false,
      focusRingVariant,
      hasTVPreferredFocus,
      nextFocusDown,
      nextFocusLeft,
      nextFocusRight,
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
        focusable={focusable}
        nextFocusUp={nextFocusUp}
        nextFocusDown={nextFocusDown}
        nextFocusLeft={nextFocusLeft}
        nextFocusRight={nextFocusRight}
        focusRingVariant={focusRingVariant}
        focusRingDisabled={focusRingDisabled}
        accessibilityHint={accessibilityHint}
        accessibilityLabel={accessibilityLabel}
        accessibilityState={accessibilityState}
        hasTVPreferredFocus={hasTVPreferredFocus}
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
