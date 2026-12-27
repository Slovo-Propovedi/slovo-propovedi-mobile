import { StyleSheet } from 'react-native'
import { COLORS } from 'shared/ui/theme'
import { BufferingIndicator } from './control-button/BufferingIndicator'
import { type PlayerControlButton } from './control-button/control-button'
import { type FullscreenTransportChrome } from './FullscreenControls.types'

/**
 * The buffering spinner that replaces the play/pause glyph inside the play
 * slot while a stream fills.
 * @param root0 - Spinner props.
 * @param root0.chrome - Persistent transport chrome overrides.
 * @param root0.dpadFocus - Native focus target of the control.
 * @param root0.isPlaying - Whether playback is active.
 * @param root0.onPress - Play/pause toggle handler.
 */
export const FullscreenTransportSpinner = ({
  chrome,
  dpadFocus,
  isPlaying,
  onPress,
}: {
  chrome?: FullscreenTransportChrome
  dpadFocus?: Parameters<typeof PlayerControlButton>[0]['dpadFocus']
  isPlaying: boolean
  onPress: () => Promise<void>
}) => (
  <BufferingIndicator
    size='large'
    onPress={onPress}
    isPlaying={isPlaying}
    dpadFocus={dpadFocus}
    style={styles.bufferingTarget}
    hitSlop={chrome?.buttonHitSlop}
    color={chrome?.buttonColor ?? COLORS.white}
  />
)

const styles = StyleSheet.create({
  bufferingTarget: {
    height: '100%',
    width: '100%',
  },
})
