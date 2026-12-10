import { ActivityIndicator, type ActivityIndicatorProps, type OpaqueColorValue } from 'react-native'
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
 * @param root0.isPlaying - Whether playback is active (picks the pause label).
 * @param root0.onPress - Guarded play/pause action shared with the transport button.
 * @param root0.size - Spinner size.
 */
export const BufferingIndicator = ({
  color,
  isPlaying,
  onPress,
  size,
}: {
  color?: OpaqueColorValue | string
  isPlaying: boolean
  onPress: () => Promise<void>
  size?: ActivityIndicatorProps['size']
}) => (
  <PressableButton
    onPress={onPress}
    testID='buffering-indicator'
    accessibilityLabel={getControlLabel(
      isPlaying ? PlayerControlButtonType.Pause : PlayerControlButtonType.Play,
    )}
  >
    <ActivityIndicator size={size} color={color} />
  </PressableButton>
)
