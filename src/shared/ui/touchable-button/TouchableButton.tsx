import { type ComponentRef, forwardRef, useState } from 'react'
import {
  type PressableStateCallbackType,
  type StyleProp,
  TouchableOpacity,
  type TouchableOpacityProps,
  type ViewStyle,
} from 'react-native'
import { hapticLight } from '../../lib/haptics'
import { usePressHaptic } from '../../lib/usePressHaptic'

// On web react-native-web only renders a real <button> (Vimium hints and
// browser semantics depend on it) when accessibilityRole='button' is passed
// explicitly, so defaulting it here keeps TouchableOpacity-based controls
// hintable without spelling the role at every call site.
interface TouchableButtonProps extends Omit<TouchableOpacityProps, 'accessibilityRole' | 'style'> {
  accessibilityRole?: TouchableOpacityProps['accessibilityRole']
  /** Skips the built-in press haptics (for already-selected tabs). */
  hapticDisabled?: boolean
  /**
   * Static style, or a callback receiving the focus/press state. TouchableOpacity
   * does not evaluate style callbacks itself, so this wrapper tracks the state.
   */
  style?: TouchableButtonStyle
  /**
   * Web tab stop forwarded to the DOM; native TouchableOpacity ignores it.
   * React-native-web's TouchableOpacity keeps it in the props it passes down.
   */
  tabIndex?: -1 | 0
}

type TouchableButtonStyle =
  ((state: PressableStateCallbackType) => StyleProp<ViewStyle>) | StyleProp<ViewStyle>

export const TouchableButton = forwardRef<
  ComponentRef<typeof TouchableOpacity>,
  TouchableButtonProps
>(
  (
    {
      accessibilityRole,
      disabled,
      hapticDisabled,
      onBlur,
      onFocus,
      onLongPress,
      onPress,
      onPressIn,
      onPressOut,
      style,
      ...props
    },
    ref,
  ) => {
    const [isFocused, setIsFocused] = useState(false)
    const [isPressed, setIsPressed] = useState(false)
    const pressHaptic = usePressHaptic({
      enabled: !disabled && !hapticDisabled,
      hasLongPress: !!onLongPress,
    })

    return (
      <TouchableOpacity
        {...props}
        ref={ref}
        disabled={disabled}
        accessibilityRole={accessibilityRole ?? 'button'}
        onBlur={event => {
          setIsFocused(false)
          onBlur?.(event)
        }}
        onFocus={event => {
          setIsFocused(true)
          onFocus?.(event)
        }}
        style={
          typeof style === 'function' ? style({ focused: isFocused, pressed: isPressed }) : style
        }
        onPressIn={event => {
          setIsPressed(true)
          pressHaptic.onPressIn()
          onPressIn?.(event)
        }}
        onPressOut={event => {
          setIsPressed(false)
          pressHaptic.onPressOut()
          onPressOut?.(event)
        }}
        onPress={event => {
          // On Android onPress can arrive BEFORE onPressOut, so a deadline still
          // pending from pressIn would pulse after this release haptic and double
          // the vibration. Settling kills that deadline first and reports whether
          // the early pulse already happened — then we must not repeat it.
          const pulseAlreadyFired = pressHaptic.settlePress()
          if (!disabled && !hapticDisabled && !pulseAlreadyFired) hapticLight()
          onPress?.(event)
        }}
        {...(onLongPress && {
          onLongPress: event => {
            // Long-press is a completed gesture: feedback fires together with the
            // action it confirms (context menu, drag start). Such elements skip the
            // early press haptic, so the tap stays a single end-of-gesture pulse.
            if (!disabled && !hapticDisabled) hapticLight()
            onLongPress?.(event)
          },
        })}
      />
    )
  },
)
TouchableButton.displayName = 'TouchableButton'
