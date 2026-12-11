import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native'
import { COLORS } from 'shared/ui/theme'
import { BufferingIndicator } from './control-button/BufferingIndicator'
import { PlayerControlButton } from './control-button/control-button'
import { PlayerControlButtonType } from './control-button/control-button.types'
import { getExcludedButtons } from './getExcludedButtons'
import { type ControlsNames } from './PlayerControls/PlayerControls.types'

// Wrapper margins of the fullscreen trio. Symmetric both sides of play, so the
// prev/play gap (28 + 40 = 68) matches play/next and the trio stays centred.
const PREV_NEXT_MARGIN = 28
const PLAY_MARGIN = 40

export const FullscreenControls = ({
  buttonSize,
  excludeButtons,
  isBuffering,
  isPlaying,
  isTrackButtonDisabled,
  onLongPressSeek,
  onPressOutSeek,
  playButtonSize,
  style,
  togglePlay,
  toggleTrack,
}: {
  buttonSize: number
  excludeButtons?: ControlsNames[]
  isBuffering: boolean
  isPlaying: boolean
  isTrackButtonDisabled: boolean
  onLongPressSeek?: (direction: 'backward' | 'forward') => void
  onPressOutSeek?: () => void
  playButtonSize: number
  style?: StyleProp<ViewStyle>
  togglePlay: () => Promise<void>
  toggleTrack: (dir: 'next' | 'prev') => Promise<void>
}) => {
  const excludedButtons = getExcludedButtons(excludeButtons)
  const showSpinner = isBuffering

  return (
    <View style={[styles.container, style]}>
      {!excludedButtons[PlayerControlButtonType.Prev] && (
        <View style={[styles.buttonWrapper, { height: buttonSize, width: buttonSize }]}>
          <PlayerControlButton
            size={buttonSize}
            color={COLORS.white}
            onPressOut={onPressOutSeek}
            isDisabled={isTrackButtonDisabled}
            type={PlayerControlButtonType.Prev}
            onPress={() => void toggleTrack('prev')}
            onLongPress={onLongPressSeek ? () => onLongPressSeek('backward') : undefined}
          />
        </View>
      )}
      {!excludedButtons[PlayerControlButtonType.Play] &&
        (showSpinner ? (
          <View
            style={[styles.playButtonWrapper, { height: playButtonSize, width: playButtonSize }]}
          >
            <BufferingIndicator
              size='large'
              color={COLORS.white}
              onPress={togglePlay}
              isPlaying={isPlaying}
              style={styles.bufferingTarget}
            />
          </View>
        ) : (
          <View
            style={[styles.playButtonWrapper, { height: playButtonSize, width: playButtonSize }]}
          >
            <PlayerControlButton
              color={COLORS.white}
              onPress={togglePlay}
              size={playButtonSize}
              type={isPlaying ? PlayerControlButtonType.Pause : PlayerControlButtonType.Play}
            />
          </View>
        ))}
      {!excludedButtons[PlayerControlButtonType.Next] && (
        <View style={[styles.buttonWrapper, { height: buttonSize, width: buttonSize }]}>
          <PlayerControlButton
            size={buttonSize}
            color={COLORS.white}
            onPressOut={onPressOutSeek}
            isDisabled={isTrackButtonDisabled}
            type={PlayerControlButtonType.Next}
            onPress={() => void toggleTrack('next')}
            onLongPress={onLongPressSeek ? () => onLongPressSeek('forward') : undefined}
          />
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  bufferingTarget: {
    height: '100%',
    width: '100%',
  },
  buttonWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: PREV_NEXT_MARGIN,
  },
  container: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  playButtonWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: PLAY_MARGIN,
  },
})
