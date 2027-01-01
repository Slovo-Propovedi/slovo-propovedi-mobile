import { forwardRef, type MouseEvent, useState } from 'react'
import { Platform, Pressable, type PressableProps, type ViewInstance } from 'react-native'
import { hapticLight } from '../../lib/haptics'
import { isTVPlatform } from '../../lib/tv/isTVPlatform'
import { usePressHaptic } from '../../lib/usePressHaptic'
import { type FocusRingVariant } from '../focus-ring/FocusRing'
import { withWebNoFocusOutline } from '../webFocusOutline'
import { PressableButtonFocusRing } from './PressableButtonFocusRing'

// On web react-native-web only renders a real <button> when
// accessibilityRole='button' is passed explicitly, so default it here.
export interface PressableButtonProps extends Omit<PressableProps, 'accessibilityRole'> {
  accessibilityRole?: PressableProps['accessibilityRole']
  /** Drops the pressed-state style: for triggers that dissolve into their own menu. */
  disablePressVisual?: boolean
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
      disablePressVisual,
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
    // The overlay ring is shared by web and Android; iOS keeps system visuals.
    const focusRingEnabled = Platform.OS !== 'ios' && !focusRingDisabled && !disabled
    const [isFocused, setIsFocused] = useState(false)

    return (
      <Pressable
        {...props}
        ref={ref}
        disabled={disabled}
        // On Android TV the focused native view already plays the system click
        // sound on the OK key-up; Pressability's JS touch sound would double it.
        android_disableSound={isTVPlatform()}
        focusable={disabled ? false : props.focusable}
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
        style={withWebNoFocusOutline(
          disablePressVisual && typeof style === 'function'
            ? state => style({ ...state, pressed: false })
            : style,
        )}
        onPress={event => {
          // On Android onPress can arrive before onPressOut: settle the pending
          // press deadline first so the release haptic is not doubled.
          const pulseAlreadyFired = pressHaptic.settlePress()
          if (!disabled && !pulseAlreadyFired) hapticLight()
          onPress?.(event)
        }}
        {...(onLongPress && {
          onLongPress: event => {
            // Long-press feedback fires with its action; skip the early press pulse.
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
        {/* A render-prop child keeps Pressable's own state contract. */}
        {typeof children === 'function' ? (
          children
        ) : (
          <>
            {children}
            {/* Gated by `focusRingEnabled` too: a button flipped to `disabled`
                while focused would otherwise keep the ring until a blur that a
                disabled button may never receive. */}
            {focusRingEnabled && isFocused ? (
              <PressableButtonFocusRing style={style} variant={focusRingVariant} />
            ) : null}
          </>
        )}
      </Pressable>
    )
  },
)
PressableButton.displayName = 'PressableButton'
