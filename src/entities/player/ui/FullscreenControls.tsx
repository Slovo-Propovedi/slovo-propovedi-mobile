import { type StyleProp, type ViewStyle } from 'react-native'
import Animated from 'react-native-reanimated'
import { playerTransportRow, playerTransportSlot } from 'shared/ui/layout'
import { COLORS } from 'shared/ui/theme'
import { PlayerControlButton } from './control-button/control-button'
import { PlayerControlButtonType } from './control-button/control-button.types'
import { type FullscreenTransportChrome } from './FullscreenControls.types'
import { FullscreenTransportSideButton } from './FullscreenTransportSideButton'
import { FullscreenTransportSpinner } from './FullscreenTransportSpinner'
import { getExcludedButtons } from './getExcludedButtons'
import { getFullscreenSlotLayerProps } from './getFullscreenSlotLayerProps'
import {
  type ControlsNames,
  type PlayerControlsFocusSlots,
} from './PlayerControls/PlayerControls.types'

// The trio lives in the shared transport slots: symmetric side margins around
// play fix the three columns, and the actions row mirrors those same slots.
export const FullscreenControls = ({
  buttonSize,
  chrome,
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
  /** Optional persistent-transport slot overrides and colour styling. */
  chrome?: FullscreenTransportChrome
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
  const buttonColor = chrome?.buttonColor ?? COLORS.white
  const iconColorStyle = chrome?.iconColorStyle
  const playSlot = chrome?.slot?.play
  const sideProps = {
    buttonSize,
    chrome,
    isDisabled: isTrackButtonDisabled,
    onLongPressSeek,
    onPressOutSeek,
    toggleTrack,
  }

  return (
    <Animated.View pointerEvents='box-none' style={[playerTransportRow, style]}>
      {!excludedButtons[PlayerControlButtonType.Prev] && (
        <FullscreenTransportSideButton
          {...sideProps}
          kind='prev'
          slot={chrome?.slot?.prev}
          dpadFocus={focusSlots?.prev}
        />
      )}
      {!excludedButtons[PlayerControlButtonType.Play] && (
        <Animated.View
          {...getFullscreenSlotLayerProps(playSlot)}
          ref={playSlot?.layerRef}
          style={[playerTransportSlot('center'), { height: playButtonSize }, playSlot?.layerStyle]}
        >
          {isBuffering ? (
            <FullscreenTransportSpinner
              chrome={chrome}
              onPress={togglePlay}
              isPlaying={isPlaying}
              dpadFocus={focusSlots?.play}
            />
          ) : (
            <PlayerControlButton
              color={buttonColor}
              onPress={togglePlay}
              size={playButtonSize}
              dpadFocus={focusSlots?.play}
              hitSlop={chrome?.buttonHitSlop}
              iconColorStyle={iconColorStyle}
              type={isPlaying ? PlayerControlButtonType.Pause : PlayerControlButtonType.Play}
            />
          )}
        </Animated.View>
      )}
      {!excludedButtons[PlayerControlButtonType.Next] && (
        <FullscreenTransportSideButton
          {...sideProps}
          kind='next'
          slot={chrome?.slot?.next}
          dpadFocus={focusSlots?.next}
        />
      )}
    </Animated.View>
  )
}
