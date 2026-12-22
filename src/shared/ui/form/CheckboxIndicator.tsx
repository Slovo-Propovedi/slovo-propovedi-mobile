import { Checkbox } from 'expo-checkbox'
import { type ColorValue, Platform, type StyleProp, type ViewStyle } from 'react-native'

// Visual-only checkbox for rows that own the toggle themselves. On web the
// nested native input is made inert so it is neither a separate Tab stop nor a
// second click target; on native it is decorative (not D-pad focusable) and
// lets touches pass through to the row.
export const CheckboxIndicator = ({
  color,
  style,
  value,
}: {
  color?: ColorValue
  style?: StyleProp<ViewStyle>
  value: boolean
}) => {
  const webInertProps = Platform.OS === 'web' ? { inert: true } : {}

  return (
    <Checkbox
      value={value}
      style={style}
      color={color}
      focusable={false}
      pointerEvents='none'
      {...webInertProps}
    />
  )
}
