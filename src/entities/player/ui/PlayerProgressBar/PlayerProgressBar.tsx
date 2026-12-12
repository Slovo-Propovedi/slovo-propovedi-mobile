import { type StyleProp, Text, View, type ViewStyle } from 'react-native'
import { millisToMinutesAndSeconds } from 'shared/lib/player'
import { useTheme } from 'shared/ui/theme'
import { createProgressBarStyles } from './PlayerProgressBar.styles'
import { useProgressPanResponder } from './useProgressPanResponder'
import { useSeekHandling } from './useSeekHandling'

export const PlayerProgressBar = ({
  downloadProgress = 0,
  duration,
  hideTime = false,
  onPreviewChange,
  onSeek,
  position,
  style,
}: {
  downloadProgress?: number
  duration: number
  hideTime?: boolean
  onPreviewChange?: (position: null | number) => void
  onSeek?: (position: number) => void
  position: number
  style?: StyleProp<ViewStyle>
}) => {
  const { currentTheme } = useTheme()
  const progressBarStyles = createProgressBarStyles(currentTheme)

  const { isDragging, onSeekCancel, onSeekEnd, onSeekStart, onSeekUpdate, previewPosition } =
    useSeekHandling(position, onSeek, onPreviewChange)
  const { containerRef, handleLayout, panResponder } = useProgressPanResponder(duration, {
    onSeekCancel,
    onSeekEnd,
    onSeekStart,
    onSeekUpdate,
  })

  const displayPosition = isDragging ? previewPosition : position
  const progress = Math.max(0, Math.min(1, duration > 0 ? displayPosition / duration : 0))
  const downloadProgressFraction = Math.max(0, Math.min(1, downloadProgress))
  const playedPercent = progress * 100
  // The buffered segment starts AT the played point, never beneath it, so the
  // two translucent fills never composite into an opaque white. Trailing
  // buffering (buffered < played, e.g. right after a source swap) collapses to
  // zero width instead of rendering backwards.
  const bufferedSegmentWidth = Math.max(0, downloadProgressFraction * 100 - playedPercent)

  return (
    <View style={[progressBarStyles.container, style]}>
      <View
        ref={containerRef}
        onLayout={handleLayout}
        {...panResponder.panHandlers}
        style={progressBarStyles.trackContainer}
        hitSlop={{ bottom: 20, left: 0, right: 0, top: 20 }}
      >
        <View style={progressBarStyles.track}>
          <View
            style={[
              progressBarStyles.downloadProgress,
              { left: `${playedPercent}%`, width: `${bufferedSegmentWidth}%` },
            ]}
          />
          <View style={[progressBarStyles.progress, { width: `${playedPercent}%` }]} />
        </View>
      </View>
      {!hideTime && (
        <View style={progressBarStyles.timeContainer}>
          <Text style={progressBarStyles.timeText}>
            {millisToMinutesAndSeconds(displayPosition)}
          </Text>
          <Text style={progressBarStyles.timeText}>{millisToMinutesAndSeconds(duration)}</Text>
        </View>
      )}
    </View>
  )
}
