import { forwardRef } from 'react'
import {
  type ButtonProps,
  type StyleProp,
  StyleSheet,
  Text,
  type TextStyle,
  type ViewInstance,
  type ViewStyle,
} from 'react-native'
import { type FocusRingVariant } from './focus-ring/FocusRing'
import { COLORS } from './theme/colors'
import { FONT_SIZES, INDENTS, RADIUSES } from './theme/themed'
import { TouchableButton } from './touchable-button/TouchableButton'

type CustomButtonProps = {
  focusRingVariant?: FocusRingVariant
  style?: StyleProp<ViewStyle>
  titleStyle?: TextStyle
} & ButtonProps

export const Button = forwardRef<ViewInstance, CustomButtonProps>(
  ({ color, disabled, focusRingVariant, style, title, titleStyle, ...rest }, ref) => {
    const buttonStyles: StyleProp<ViewStyle>[] = [styles.button]

    if (disabled) buttonStyles.push({ backgroundColor: COLORS.disabled })

    buttonStyles.push(style)

    return (
      <TouchableButton
        ref={ref}
        disabled={disabled}
        style={buttonStyles}
        focusRingVariant={focusRingVariant}
        {...rest}
      >
        <Text style={[styles.text, titleStyle, { color }]}>{title}</Text>
      </TouchableButton>
    )
  },
)

Button.displayName = 'Button'

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    backgroundColor: COLORS.blue,
    borderRadius: RADIUSES.low,
    justifyContent: 'center',
    padding: INDENTS.middle,
  },
  text: {
    fontSize: FONT_SIZES.h5,
    textTransform: 'uppercase',
  },
})
