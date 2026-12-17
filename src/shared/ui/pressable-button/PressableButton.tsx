import { forwardRef, type MouseEvent, useState } from 'react'
import { Platform, Pressable, type PressableProps, type ViewInstance } from 'react-native'
import { hapticLight } from '../../lib/haptics'
import { isTVPlatform } from '../../lib/tv/isTVPlatform'
import { usePressHaptic } from '../../lib/usePressHaptic'
import { FocusRing, type FocusRingVariant } from '../focus-ring/FocusRing'
import { getFocusRingRadius } from '../focus-ring/focusRing.lib'

// On web react-native-web only renders a real <button> (Vimium hints and
// browser semantics depend on it) when accessibilityRole='button' is passed
// explicitly, so defaulting it here keeps interactive controls hintable
// without spelling the role at every call site.
export interface PressableButtonProps extends Omit<PressableProps, 'accessibilityRole'> {
  accessibilityRole?: PressableProps['accessibilityRole']
  /**
   * Android keyboard/D-pad: skips the built-in focus-ring overlay for controls
   * that draw their own (slider cards and titles).
   */
  focusRingDisabled?: boolean
  /**
   * See FocusRing: `contrast` for hosts filled with the theme primary color, so
   * the ring stays visible against the fill (white in dark, black in light).
   */
  focusRingVariant?: FocusRingVariant
  /** Desktop web only: react-native-web binds it to the DOM contextmenu event. */
  onContextMenu?: (event: MouseEvent) => void
}

export const PressableButton = forwardRef<ViewInstance, PressableButtonProps>(
  (
    {
      accessibilityRole,
      children,
      disabled,
      focusRingDisabled,
      focusRingVariant,
      onBlur,
      onContextMenu,
      onFocus,
      onLongPress,
      onPress,
      onPressIn,
      onPressOut,
      onTouchMove,
      style,
      ...props
    },
    ref,
  ) => {
    const pressHaptic = usePressHaptic({ enabled: !disabled, hasLongPress: !!onLongPress })
    // Android keyboard/D-pad focus is the only native focus source (touch never
    // moves it), so no modality gate is needed — web and iOS keep their visuals.
    const focusRingEnabled = Platform.OS === 'android' && !focusRingDisabled && !disabled
    const [isFocused, setIsFocused] = useState(false)

    return (
      <Pressable
        {...props}
        ref={ref}
        style={style}
        disabled={disabled}
        // On Android TV the focused native view already plays the system click
        // sound on the OK key-up; Pressability's JS touch sound would double it.
        android_disableSound={isTVPlatform()}
        accessibilityRole={accessibilityRole ?? 'button'}
        onPressOut={event => {
          pressHaptic.onPressOut()
          onPressOut?.(event)
        }}
        onPressIn={event => {
          pressHaptic.onPressIn(event)
          onPressIn?.(event)
        }}
        onTouchMove={event => {
          pressHaptic.onTouchMove(event)
          onTouchMove?.(event)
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
          if (!disabled && !pulseAlreadyFired) hapticLight()
          onPress?.(event)
        }}
        {...(onLongPress && {
          onLongPress: event => {
            // Long-press is a completed gesture: feedback fires together with the
            // action it confirms (context menu, drag start). Such elements skip the
            // early press haptic, so the tap stays a single end-of-gesture pulse.
            if (!disabled) hapticLight()
            onLongPress?.(event)
          },
        })}
        {...(Platform.OS === 'web' &&
          onContextMenu && {
            // Extra DOM-event props are meaningless on native; gate them to web explicitly.
            onContextMenu,
          })}
      >
        {/* A render-prop child keeps Pressable's own state contract; the ring then
            stays out of the way (no such consumer today). */}
        {typeof children === 'function' ? (
          children
        ) : (
          <>
            {children}
            {/* Gated by `focusRingEnabled` too: a button flipped to `disabled`
                while focused would otherwise keep the ring until a blur that a
                disabled button may never receive. */}
            {focusRingEnabled && isFocused ? (
              <FocusRing variant={focusRingVariant} radius={getFocusRingRadius(style)} />
            ) : null}
          </>
        )}
      </Pressable>
    )
  },
)
PressableButton.displayName = 'PressableButton'
