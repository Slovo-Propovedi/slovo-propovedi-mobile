import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native'
import { playerTransportRow, playerTransportSlot } from 'shared/ui/layout'
import { COLORS } from 'shared/ui/theme'
import { BufferingIndicator } from './control-button/BufferingIndicator'
import { PlayerControlButton } from './control-button/control-button'
import { PlayerControlButtonType } from './control-button/control-button.types'
import { getExcludedButtons } from './getExcludedButtons'
import {
  type ControlsNames,
  type PlayerControlsFocusSlots,
} from './PlayerControls/PlayerControls.types'

// The trio lives in the shared transport slots: symmetric side margins around
// play fix the three columns, and the actions row mirrors those same slots.
export const FullscreenControls = ({
  buttonSize,
  excludeButtons,
  focusSlots,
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
  /** Native D-pad focus gate props per transport button. */
  focusSlots?: PlayerControlsFocusSlots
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
    <View style={[playerTransportRow, style]}>
      {!excludedButtons[PlayerControlButtonType.Prev] && (
        <View style={playerTransportSlot('side')}>
          <PlayerControlButton
            size={buttonSize}
            color={COLORS.white}
            onPressOut={onPressOutSeek}
            dpadFocus={focusSlots?.prev}
            isDisabled={isTrackButtonDisabled}
            type={PlayerControlButtonType.Prev}
            onPress={() => void toggleTrack('prev')}
            onLongPress={onLongPressSeek ? () => onLongPressSeek('backward') : undefined}
          />
        </View>
      )}
      {!excludedButtons[PlayerControlButtonType.Play] &&
        (showSpinner ? (
          <View style={[playerTransportSlot('center'), { height: playButtonSize }]}>
            <BufferingIndicator
              size='large'
              color={COLORS.white}
              onPress={togglePlay}
              isPlaying={isPlaying}
              dpadFocus={focusSlots?.play}
              style={styles.bufferingTarget}
            />
          </View>
        ) : (
          <View style={[playerTransportSlot('center'), { height: playButtonSize }]}>
            <PlayerControlButton
              color={COLORS.white}
              onPress={togglePlay}
              size={playButtonSize}
              dpadFocus={focusSlots?.play}
              type={isPlaying ? PlayerControlButtonType.Pause : PlayerControlButtonType.Play}
            />
          </View>
        ))}
      {!excludedButtons[PlayerControlButtonType.Next] && (
        <View style={playerTransportSlot('side')}>
          <PlayerControlButton
            size={buttonSize}
            color={COLORS.white}
            onPressOut={onPressOutSeek}
            dpadFocus={focusSlots?.next}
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
})
