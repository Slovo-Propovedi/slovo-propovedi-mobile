import { forwardRef } from 'react'
import {
  Platform,
  Pressable,
  type StyleProp,
  TouchableOpacity,
  type TouchableOpacityProps,
  type ViewInstance,
  type ViewStyle,
} from 'react-native'
import { isTVPlatform } from '../../lib/tv'
import { FocusRing, type FocusRingVariant } from '../focus-ring/FocusRing'
import { getFocusRingRadius } from '../focus-ring/focusRing.lib'
import { webNoFocusOutlineStyle } from '../webFocusOutline'
import { useTouchableButtonHandlers } from './lib/useTouchableButtonHandlers'
import { resolveTouchableActiveOpacity } from './touchableActiveOpacity'

// On web react-native-web only renders a real <button> (Vimium hints and
// browser semantics depend on it) when accessibilityRole='button' is passed
// explicitly, so defaulting it here keeps TouchableOpacity-based controls
// hintable without spelling the role at every call site.
interface TouchableButtonProps extends Omit<TouchableOpacityProps, 'accessibilityRole' | 'style'> {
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
  style?: StyleProp<ViewStyle>
  /** Web tab stop; RNW's TouchableOpacity passes it down, native ignores it. */
  tabIndex?: -1 | 0
}

export const TouchableButton = forwardRef<ViewInstance, TouchableButtonProps>(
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
    // Android keyboard/D-pad focus is the only native focus source (touch never
    // moves it), so no modality gate is needed — web and iOS keep their visuals.
    const focusRingEnabled = Platform.OS !== 'ios' && !focusRingDisabled && !disabled
    const isTV = isTVPlatform()
    const resolvedActiveOpacity = resolveTouchableActiveOpacity(isTV, activeOpacity)
    const { handlers, isFocused } = useTouchableButtonHandlers({
      disabled,
      focusRingEnabled,
      hapticDisabled,
      onBlur,
      onFocus,
      onLongPress,
      onPress,
      onPressIn,
      onPressOut,
    })

    const resolvedStyle = Platform.OS === 'web' ? [style, webNoFocusOutlineStyle] : style

    const content = (
      <>
        {children}
        {/* Gated by `focusRingEnabled` too: a button flipped to `disabled` while
            focused would otherwise keep the ring until a blur that a disabled
            button may never receive. */}
        {focusRingEnabled && isFocused ? (
          <FocusRing variant={focusRingVariant} radius={getFocusRingRadius(style)} />
        ) : null}
      </>
    )

    if (Platform.OS === 'android' && isTV)
      // On Android TV the focused native view already plays the system click
      // sound on the OK key-up (View.onKeyUp -> performClick). TouchableOpacity's
      // Pressability config drops `touchSoundDisabled`, so its TV press-out path
      // would add a second JS touch sound; Pressable accepts android_disableSound
      // directly. TV never dims on press (activeOpacity resolves to 1), so the
      // visual result matches TouchableOpacity.
      return (
        <Pressable
          {...props}
          {...handlers}
          ref={ref}
          disabled={disabled}
          android_disableSound
          style={resolvedStyle}
          accessibilityRole={accessibilityRole ?? 'button'}
        >
          {content}
        </Pressable>
      )

    return (
      <TouchableOpacity
        {...props}
        {...handlers}
        ref={ref}
        disabled={disabled}
        style={resolvedStyle}
        activeOpacity={resolvedActiveOpacity}
        accessibilityRole={accessibilityRole ?? 'button'}
      >
        {content}
      </TouchableOpacity>
    )
  },
)
TouchableButton.displayName = 'TouchableButton'
