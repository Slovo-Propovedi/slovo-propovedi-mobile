import { useState } from 'react'
import { type BlurEvent, type FocusEvent, type GestureResponderEvent } from 'react-native'
import { hapticLight } from '../../../lib/haptics'
import { usePressHaptic } from '../../../lib/usePressHaptic'

/**
 * Event handlers and focus state shared by the Pressable and TouchableOpacity
 * hosts of `TouchableButton`: press haptics, press opacity hooks and the
 * Android focus ring toggle.
 * @param params - Caller handlers and feedback flags of one button.
 * @param params.disabled - Button is disabled.
 * @param params.focusRingEnabled - Draw the built-in focus ring on focus.
 * @param params.hapticDisabled - Skip built-in press haptics.
 * @param params.onBlur - Caller blur handler.
 * @param params.onFocus - Caller focus handler.
 * @param params.onLongPress - Caller long-press handler.
 * @param params.onPress - Caller press handler.
 * @param params.onPressIn - Caller press-in handler.
 * @param params.onPressOut - Caller press-out handler.
 * @returns Handlers for the host and whether it currently owns focus.
 */
export const useTouchableButtonHandlers = ({
  disabled = false,
  focusRingEnabled,
  hapticDisabled = false,
  onBlur,
  onFocus,
  onLongPress,
  onPress,
  onPressIn,
  onPressOut,
}: {
  disabled?: boolean
  focusRingEnabled: boolean
  hapticDisabled?: boolean
  onBlur?: (event: BlurEvent) => unknown
  onFocus?: (event: FocusEvent) => unknown
  onLongPress?: (event: GestureResponderEvent) => unknown
  onPress?: (event: GestureResponderEvent) => unknown
  onPressIn?: (event: GestureResponderEvent) => unknown
  onPressOut?: (event: GestureResponderEvent) => unknown
}) => {
  const pressHaptic = usePressHaptic({
    enabled: !disabled && !hapticDisabled,
    hasLongPress: !!onLongPress,
  })
  const [isFocused, setIsFocused] = useState(false)

  const handlers = {
    onBlur: (event: BlurEvent) => {
      if (focusRingEnabled) setIsFocused(false)
      onBlur?.(event)
    },
    onFocus: (event: FocusEvent) => {
      if (focusRingEnabled) setIsFocused(true)
      onFocus?.(event)
    },
    onLongPress: onLongPress
      ? (event: GestureResponderEvent) => {
          // Long-press is a completed gesture: feedback fires together with the
          // action it confirms (context menu, drag start). Such elements skip the
          // early press haptic, so the tap stays a single end-of-gesture pulse.
          if (!disabled && !hapticDisabled) hapticLight()
          onLongPress(event)
        }
      : undefined,
    onPress: (event: GestureResponderEvent) => {
      // On Android onPress can arrive BEFORE onPressOut, so a deadline still
      // pending from pressIn would pulse after this release haptic and double
      // the vibration. Settling kills that deadline first and reports whether
      // the early pulse already happened — then we must not repeat it.
      const pulseAlreadyFired = pressHaptic.settlePress()
      if (!disabled && !hapticDisabled && !pulseAlreadyFired) hapticLight()
      onPress?.(event)
    },
    onPressIn: (event: GestureResponderEvent) => {
      pressHaptic.onPressIn()
      onPressIn?.(event)
    },
    onPressOut: (event: GestureResponderEvent) => {
      pressHaptic.onPressOut()
      onPressOut?.(event)
    },
  }

  return { handlers, isFocused }
}
