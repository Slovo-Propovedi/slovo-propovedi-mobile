import { View } from 'react-native'
import { OnboardingTarget } from 'features/onboarding'
import { BufferingIndicator, PlayerControlButton, PlayerControlButtonType } from 'entities/player'
import { type ThemeColors } from 'shared/ui/theme'
import { useMiniPillFocusTarget } from './miniPillFocusContext'
import { type createMiniStyles, MINI_PLAY_HIT_SLOP } from './miniStyles'

// The compact pill has a single roving stop: the play/pause button.
const COMPACT_PLAY_FOCUS_SLOT = 0

/**
 * Play/pause side of the mini pill: the buffering spinner or the transport
 * button, wrapped in its onboarding target.
 * @param root0 - Transport props.
 * @param root0.currentTheme - Active theme colors.
 * @param root0.miniStyles - Pill styles built for the active theme.
 * @param root0.onPlayPause - Play/pause toggle handler.
 * @param root0.playing - Whether playback is active.
 * @param root0.showSpinner - Whether to show the buffering spinner instead.
 */
export const MiniPlayerTransport = ({
  currentTheme,
  miniStyles,
  onPlayPause,
  playing,
  showSpinner,
}: {
  currentTheme: ThemeColors
  miniStyles: ReturnType<typeof createMiniStyles>
  onPlayPause: () => Promise<void>
  playing: boolean
  showSpinner: boolean
}) => {
  const dpadFocus = useMiniPillFocusTarget(COMPACT_PLAY_FOCUS_SLOT)

  return (
    <View style={miniStyles.miniControls}>
      <OnboardingTarget id='player.mini-play-pause'>
        {showSpinner ? (
          <BufferingIndicator
            size={30}
            isPlaying={playing}
            dpadFocus={dpadFocus}
            onPress={onPlayPause}
            color={currentTheme.text}
            hitSlop={MINI_PLAY_HIT_SLOP}
            style={miniStyles.miniPlayButton}
          />
        ) : (
          <PlayerControlButton
            size={30}
            dpadFocus={dpadFocus}
            onPress={onPlayPause}
            color={currentTheme.text}
            hitSlop={MINI_PLAY_HIT_SLOP}
            style={miniStyles.miniPlayButton}
            type={playing ? PlayerControlButtonType.Pause : PlayerControlButtonType.Play}
          />
        )}
      </OnboardingTarget>
    </View>
  )
}
