import { type OpaqueColorValue, type StyleProp, View, type ViewStyle } from 'react-native'
import { useTheme } from 'shared/ui/theme'
import { BufferingIndicator } from '../control-button/BufferingIndicator'
import { PlayerControlButton } from '../control-button/control-button'
import { PlayerControlButtonType } from '../control-button/control-button.types'
import { getExcludedButtons } from '../getExcludedButtons'
import { playerControlsStyles as styles } from './PlayerControls.styles'
import {
  type ControlsNames,
  type PlayerControlsFocusSlots,
  type PlayerControlsSize,
} from './PlayerControls.types'

export const DefaultControls = ({
  color,
  excludeButtons,
  focusSlots,
  hasCurrentAudio,
  isBuffering,
  isPlaying,
  isTrackButtonDisabled,
  prevNextSize,
  size,
  style,
  togglePlay,
  toggleTrack,
}: {
  /** Shared tint of the prev/play/next glyphs; omitted keeps the button's default black. */
  color?: OpaqueColorValue | string
  excludeButtons?: ControlsNames[]
  /** Native D-pad focus gate props per transport button. */
  focusSlots?: PlayerControlsFocusSlots
  hasCurrentAudio: boolean
  isBuffering: boolean
  isPlaying: boolean
  isTrackButtonDisabled: boolean
  /** Optional prev/next glyph size; defaults to the base size (play stays 2×). */
  prevNextSize?: number
  size: PlayerControlsSize
  style?: StyleProp<ViewStyle>
  togglePlay: () => Promise<void>
  toggleTrack: (dir: 'next' | 'prev') => Promise<void>
}) => {
  const { currentTheme } = useTheme()
  const excludedButtons = getExcludedButtons(excludeButtons)
  const showSpinner = isBuffering

  return (
    <View testID='controls-container' style={[styles.controlsContainer, style]}>
      {!excludedButtons[PlayerControlButtonType.Prev] && (
        <PlayerControlButton
          color={color}
          size={prevNextSize ?? size}
          dpadFocus={focusSlots?.prev}
          isDisabled={isTrackButtonDisabled}
          type={PlayerControlButtonType.Prev}
          onPress={() => void toggleTrack('prev')}
        />
      )}
      {!excludedButtons[PlayerControlButtonType.Play] &&
        (showSpinner ? (
          <BufferingIndicator
            onPress={togglePlay}
            isPlaying={isPlaying}
            dpadFocus={focusSlots?.play}
            color={currentTheme.primary}
            size={size * 2 - styles.bufferingText.fontSize}
          />
        ) : (
          <PlayerControlButton
            color={color}
            size={size * 2}
            onPress={togglePlay}
            dpadFocus={focusSlots?.play}
            isDisabled={!hasCurrentAudio}
            type={isPlaying ? PlayerControlButtonType.Pause : PlayerControlButtonType.Play}
          />
        ))}
      {!excludedButtons[PlayerControlButtonType.Next] && (
        <PlayerControlButton
          color={color}
          size={prevNextSize ?? size}
          dpadFocus={focusSlots?.next}
          isDisabled={isTrackButtonDisabled}
          type={PlayerControlButtonType.Next}
          onPress={() => void toggleTrack('next')}
        />
      )}
    </View>
  )
}
