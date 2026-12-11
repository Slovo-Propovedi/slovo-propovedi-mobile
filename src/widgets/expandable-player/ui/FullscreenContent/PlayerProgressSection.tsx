import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { type AudioPlayerData } from 'entities/sermon'
import { millisToMinutesAndSeconds } from 'shared/lib/player'
import { INDENTS } from 'shared/ui/theme'
import { type createStyles } from '../ExpandablePlayer/styles'
import { FullscreenDownloadProgressBar } from './FullscreenDownloadProgressBar'

const SHOW_REMAINING_LABEL = 'Показать оставшееся время'
const SHOW_ELAPSED_LABEL = 'Показать прошедшее время'
const MINUS_SIGN = '−'

const formatRemaining = (remainingMillis: number) =>
  `${MINUS_SIGN}${millisToMinutesAndSeconds(Math.max(0, remainingMillis))}`

export const PlayerProgressSection = ({
  audio,
  duration,
  position,
  seekTo,
  styles,
}: {
  audio: AudioPlayerData
  duration: number
  position: number
  seekTo: (position: number) => void
  styles: ReturnType<typeof createStyles>
}) => {
  const [previewPosition, setPreviewPosition] = useState<null | number>(null)
  const [showsRemaining, setShowsRemaining] = useState(false)

  const displayPosition = previewPosition ?? position
  const leftLabel = showsRemaining
    ? formatRemaining(duration - displayPosition)
    : millisToMinutesAndSeconds(displayPosition)

  return (
    <View style={styles.progressSection}>
      <View style={styles.progressBarSlot} testID='player-progress-bar-slot'>
        <FullscreenDownloadProgressBar
          hideTime
          duration={duration}
          position={position}
          audioUrl={audio.audioUrl}
          onPreviewChange={setPreviewPosition}
          onSeek={nextPosition => void seekTo(nextPosition)}
        />
      </View>
      <View style={styles.progressTimeRow} testID='player-progress-time-row'>
        <Pressable
          hitSlop={INDENTS.low}
          accessibilityRole='button'
          onPress={() => setShowsRemaining(current => !current)}
          accessibilityLabel={showsRemaining ? SHOW_ELAPSED_LABEL : SHOW_REMAINING_LABEL}
        >
          <Text style={styles.timeText}>{leftLabel}</Text>
        </Pressable>
        <Text style={[styles.timeText, styles.timeTextEnd]}>
          {millisToMinutesAndSeconds(duration)}
        </Text>
      </View>
    </View>
  )
}
