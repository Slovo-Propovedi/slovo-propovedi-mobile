import { type ComponentRef, forwardRef, useState } from 'react'
import { Platform, TouchableOpacity, type TouchableOpacityProps } from 'react-native'
import { hapticLight } from '../../lib/haptics'
import { isTVPlatform } from '../../lib/tv'
import { usePressHaptic } from '../../lib/usePressHaptic'
import { FocusRing, type FocusRingVariant } from '../focus-ring/FocusRing'
import { getFocusRingRadius } from '../focus-ring/focusRing.lib'
import { resolveTouchableActiveOpacity } from './touchableActiveOpacity'

// On web react-native-web only renders a real <button> (Vimium hints and
// browser semantics depend on it) when accessibilityRole='button' is passed
// explicitly, so defaulting it here keeps TouchableOpacity-based controls
// hintable without spelling the role at every call site.
interface TouchableButtonProps extends Omit<TouchableOpacityProps, 'accessibilityRole'> {
  accessibilityRole?: TouchableOpacityProps['accessibilityRole']
  /**
   * Android keyboard/D-pad: skips the built-in focus-ring overlay for controls
   * that draw their own (slider cards).
   */
  focusRingDisabled?: boolean
  /**
   * See FocusRing: `contrast` for hosts filled with the theme primary color, so
   * the ring stays visible against the fill (white in dark, black in light).
   */
  focusRingVariant?: FocusRingVariant
  /** Skips the built-in press haptics (for already-selected tabs). */
  hapticDisabled?: boolean
  /**
   * Web tab stop forwarded to the DOM; native TouchableOpacity ignores it.
   * React-native-web's TouchableOpacity keeps it in the props it passes down.
   */
  tabIndex?: -1 | 0
}

export const TouchableButton = forwardRef<
  ComponentRef<typeof TouchableOpacity>,
  TouchableButtonProps
>(
  (
    {
      accessibilityRole,
      activeOpacity,
      children,
      disabled,
      focusRingDisabled,
      focusRingVariant,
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
    const pressHaptic = usePressHaptic({
      enabled: !disabled && !hapticDisabled,
      hasLongPress: !!onLongPress,
    })
    // Android keyboard/D-pad focus is the only native focus source (touch never
    // moves it), so no modality gate is needed — web and iOS keep their visuals.
    const focusRingEnabled = Platform.OS === 'android' && !focusRingDisabled && !disabled
    const [isFocused, setIsFocused] = useState(false)
    const resolvedActiveOpacity = resolveTouchableActiveOpacity(isTVPlatform(), activeOpacity)

    return (
      <TouchableOpacity
        {...props}
        ref={ref}
        style={style}
        disabled={disabled}
        activeOpacity={resolvedActiveOpacity}
        accessibilityRole={accessibilityRole ?? 'button'}
        onPressIn={event => {
          pressHaptic.onPressIn()
          onPressIn?.(event)
        }}
        onPressOut={event => {
          pressHaptic.onPressOut()
          onPressOut?.(event)
        }}
        onBlur={event => {
          if (focusRingEnabled) setIsFocused(false)
          onBlur?.(event)
        }}
        onFocus={event => {
          if (focusRingEnabled) setIsFocused(true)
          onFocus?.(event)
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
      >
        {children}
        {/* Gated by `focusRingEnabled` too: a button flipped to `disabled` while
            focused would otherwise keep the ring until a blur that a disabled
            button may never receive. */}
        {focusRingEnabled && isFocused ? (
          <FocusRing variant={focusRingVariant} radius={getFocusRingRadius(style)} />
        ) : null}
      </TouchableOpacity>
    )
  },
)
TouchableButton.displayName = 'TouchableButton'
