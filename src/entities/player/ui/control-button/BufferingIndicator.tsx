import {
  ActivityIndicator,
  type ActivityIndicatorProps,
  type OpaqueColorValue,
  type PressableProps,
  type StyleProp,
  StyleSheet,
  type ViewStyle,
} from 'react-native'
import { type DpadFocusTarget } from 'shared/lib/tv'
import { PressableButton } from 'shared/ui/pressable-button'
import { PlayerControlButtonType } from './control-button.types'
import { getControlLabel } from './getControlLabel'

/**
 * Buffering spinner that doubles as the transport button: while a track
 * buffers, tapping the spinner runs the same guarded play/pause action the
 * replaced transport button would run. Without the tap the web spinner can
 * hang forever when autoplay was rejected (link open without a gesture) —
 * the listener then forces playback instead of reloading the page.
 * @param root0 - Indicator props.
 * @param root0.color - Spinner tint.
 * @param root0.dpadFocus - Native D-pad gate props of the control.
 * @param root0.hitSlop - Touch-target padding around the spinner.
 * @param root0.isPlaying - Whether playback is active (picks the pause label).
 * @param root0.onPress - Guarded play/pause action shared with the transport button.
 * @param root0.size - Spinner size.
 * @param root0.style - Layout for the pressable zone (defaults to its intrinsic size).
 */
export const BufferingIndicator = ({
  color,
  dpadFocus,
  hitSlop,
  isPlaying,
  onPress,
  size,
  style,
}: {
  color?: OpaqueColorValue | string
  /** Native D-pad gate props of the control (focusable/nextFocus/ref). */
  dpadFocus?: DpadFocusTarget
  hitSlop?: PressableProps['hitSlop']
  isPlaying: boolean
  onPress: () => Promise<void>
  size?: ActivityIndicatorProps['size']
  style?: StyleProp<ViewStyle>
}) => {
  const { ref, ...focusProps } = dpadFocus ?? {}

  return (
    <PressableButton
      ref={ref}
      {...focusProps}
      onPress={onPress}
      hitSlop={hitSlop}
      style={[styles.pressable, style]}
      accessibilityLabel={getControlLabel(
        isPlaying ? PlayerControlButtonType.Pause : PlayerControlButtonType.Play,
      )}
    >
      <ActivityIndicator size={size} color={color} />
    </PressableButton>
  )
}

const styles = StyleSheet.create({
  pressable: {
    alignItems: 'center',
    justifyContent: 'center',
  },
})
