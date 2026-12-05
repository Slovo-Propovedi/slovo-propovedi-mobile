import {
  type AccessibilityState,
  type GestureResponderEvent,
  type StyleProp,
  StyleSheet,
  type ViewStyle,
} from 'react-native'
import { COLORS } from './theme/colors'
import { TouchableButton } from './touchable-button/TouchableButton'

export interface TouchableItemProps {
  accessibilityHint?: string
  accessibilityLabel?: string
  accessibilityState?: AccessibilityState
  children: React.ReactNode
  disabled?: boolean
  noDisabledBackground?: boolean
  onPress: (event: GestureResponderEvent) => void
  style?: StyleProp<ViewStyle>
  testID?: string
}

export const TouchableItem = ({
  accessibilityHint,
  accessibilityLabel,
  accessibilityState,
  children,
  disabled = false,
  noDisabledBackground = false,
  onPress,
  style,
  testID,
}: TouchableItemProps) => {
  const buttonStyles: StyleProp<ViewStyle>[] = [styles.item]

  if (disabled && !noDisabledBackground) buttonStyles.push({ backgroundColor: COLORS.disabled })

  buttonStyles.push(style)

  return (
    <TouchableButton
      testID={testID}
      onPress={onPress}
      disabled={disabled}
      style={buttonStyles}
      accessibilityHint={accessibilityHint}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={accessibilityState}
    >
      {children}
    </TouchableButton>
  )
}

const styles = StyleSheet.create({
  item: {
    width: '100%',
  },
})
