import { Platform, type StyleProp, Text, View, type ViewStyle } from 'react-native'
import { millisToMinutesAndSeconds } from 'shared/lib/player'
import { type DpadFocusTarget } from 'shared/lib/tv'
import { useSliderFocusRing } from 'shared/ui'
import { useTheme } from 'shared/ui/theme'
import { createProgressBarStyles } from './PlayerProgressBar.styles'
import { ProgressBarFocusHost } from './ProgressBarFocusHost'
import { useProgressPanResponder } from './useProgressPanResponder'
import { useSeekHandling } from './useSeekHandling'

export const PlayerProgressBar = ({
  downloadProgress = 0,
  dpadFocus,
  duration,
  hideTime = false,
  onFocusChange,
  onPreviewChange,
  onSeek,
  position,
  style,
}: {
  downloadProgress?: number
  dpadFocus?: DpadFocusTarget
  duration: number
  hideTime?: boolean
  onFocusChange?: (isFocused: boolean) => void
  onPreviewChange?: (position: null | number) => void
  onSeek?: (position: number) => void
  position: number
  style?: StyleProp<ViewStyle>
}) => {
  const { currentTheme } = useTheme()
  const progressBarStyles = createProgressBarStyles(currentTheme)
  const { isFocused, onBlur, onFocus } = useSliderFocusRing()
  // Only the fullscreen bar wires focus reporting; elsewhere the bar stays the
  // plain, non-focusable surface it has always been.
  const isFocusTarget = onFocusChange !== undefined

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

  const handleFocus = () => {
    onFocus()
    onFocusChange?.(true)
  }

  const handleBlur = () => {
    onBlur()
    onFocusChange?.(false)
  }

  const content = (
    <>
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
    </>
  )

  if (!isFocusTarget || Platform.OS === 'ios')
    return <View style={[progressBarStyles.container, style]}>{content}</View>

  return (
    <ProgressBarFocusHost
      style={style}
      position={position}
      duration={duration}
      onBlur={handleBlur}
      dpadFocus={dpadFocus}
      isFocused={isFocused}
      onFocus={handleFocus}
      containerStyle={progressBarStyles.container}
    >
      {content}
    </ProgressBarFocusHost>
  )
}
