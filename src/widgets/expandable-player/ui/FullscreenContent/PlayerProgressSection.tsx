import { useState } from 'react'
import { Text, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { type AudioPlayerData } from 'entities/sermon'
import { millisToMinutesAndSeconds } from 'shared/lib/player'
import { type DpadFocusTarget } from 'shared/lib/tv'
import { PressableButton } from 'shared/ui/pressable-button'
import { INDENTS } from 'shared/ui/theme'
import { type createStyles } from '../ExpandablePlayer/styles'
import { useExpandFocusInert } from './expandStagingContext'
import { FullscreenDownloadProgressBar } from './FullscreenDownloadProgressBar'
import { type SeekDirection } from './keyboardTargetGuards'
import { useExpandSecondaryStyle } from './useExpandStageStyles'
import { useProgressBarArrowSeek } from './useProgressBarArrowSeek'

const SHOW_REMAINING_LABEL = 'Показать оставшееся время'
const SHOW_ELAPSED_LABEL = 'Показать прошедшее время'
const MINUS_SIGN = '−'

const formatRemaining = (remainingMillis: number) =>
  `${MINUS_SIGN}${millisToMinutesAndSeconds(Math.max(0, remainingMillis))}`

export const PlayerProgressSection = ({
  audio,
  duration,
  durationFocus,
  position,
  progressFocus,
  seekTo,
  startSeek,
  stopSeek,
  styles,
  tapSeek,
}: {
  audio: AudioPlayerData
  duration: number
  durationFocus?: DpadFocusTarget
  position: number
  progressFocus?: DpadFocusTarget
  seekTo: (position: number) => void
  startSeek: (direction: SeekDirection) => void
  stopSeek: () => void
  styles: ReturnType<typeof createStyles>
  tapSeek: (direction: SeekDirection) => void
}) => {
  const [previewPosition, setPreviewPosition] = useState<null | number>(null)
  const [showsRemaining, setShowsRemaining] = useState(false)
  const [isBarFocused, setIsBarFocused] = useState(false)
  const secondaryStyle = useExpandSecondaryStyle()
  const inertProps = useExpandFocusInert()

  useProgressBarArrowSeek({ enabled: isBarFocused, startSeek, stopSeek, tapSeek })

  const displayPosition = previewPosition ?? position
  const elapsedLabel = millisToMinutesAndSeconds(displayPosition)
  const durationLabel = showsRemaining
    ? formatRemaining(duration - displayPosition)
    : millisToMinutesAndSeconds(duration)
  const { ref: durationRef, ...durationChainProps } = durationFocus ?? {}

  return (
    <Animated.View {...inertProps} style={[styles.progressSection, secondaryStyle]}>
      <View style={styles.progressBarSlot} testID='player-progress-bar-slot'>
        <FullscreenDownloadProgressBar
          hideTime
          duration={duration}
          position={position}
          dpadFocus={progressFocus}
          audioUrl={audio.audioUrl}
          onFocusChange={setIsBarFocused}
          onPreviewChange={setPreviewPosition}
          onSeek={nextPosition => void seekTo(nextPosition)}
        />
      </View>
      <View style={styles.progressTimeRow} testID='player-progress-time-row'>
        <Text style={styles.timeText}>{elapsedLabel}</Text>
        <PressableButton
          ref={durationRef}
          {...durationChainProps}
          hitSlop={INDENTS.low}
          accessibilityState={{ selected: showsRemaining }}
          onPress={() => setShowsRemaining(current => !current)}
          accessibilityLabel={showsRemaining ? SHOW_ELAPSED_LABEL : SHOW_REMAINING_LABEL}
        >
          <Text style={[styles.timeText, styles.timeTextEnd]}>{durationLabel}</Text>
        </PressableButton>
      </View>
    </Animated.View>
  )
}
