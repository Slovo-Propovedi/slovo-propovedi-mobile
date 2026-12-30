import { useRef } from 'react'
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native'
import Animated, { type AnimatedStyle, type SharedValue } from 'react-native-reanimated'
import { type AudioPlayerData } from 'entities/sermon'
import { hapticLight } from 'shared/lib/haptics'
import { useBarBottomPadding } from 'shared/ui/layout'
import { getFullscreenArtworkFit } from '../../lib/fullscreenArtworkLayout'
import { getWidePlayerComposition } from '../../lib/wideFullscreenPlayerLayout'
import { usePlayerWindowSize } from '../../model/usePlayerWindowSize'
import { type createStyles } from '../ExpandablePlayer/styles'
import { DetailsOverlay } from './DetailsOverlay'
import { useExpandFocusInert } from './expandStagingContext'
import { type SeekDirection } from './keyboardTargetGuards'
import { PlayerEdgeSeekZones } from './PlayerEdgeSeekZones'
import { useExpandInverseScaleStyle } from './useExpandInverseScaleStyle'
import { getFullscreenMiddleArea } from './useFullscreenCollapseStyles'

// Pan activates at 15px, so a pointer that moved further than this was a drag,
// not a tap.
const MAX_TAP_DRIFT_PX = 10

export const PlayerMiddleArea = ({
  artworkStyle,
  audio,
  insets,
  isWide = false,
  onCloseDetails,
  onTogglePlay,
  progress,
  showDetails,
  startSeek,
  stopSeek,
  styles,
  tapSeek,
}: {
  /** Staged collapse opacity of the artwork wrapper. */
  artworkStyle?: AnimatedStyle<ViewStyle>
  audio: AudioPlayerData
  insets: { left: number; right: number; top: number }
  /** Wide layout: the slot matches the wide artwork cap and shifts with the panel. */
  isWide?: boolean
  onCloseDetails: () => void
  onTogglePlay: () => void
  /** Expand/collapse progress driving the placeholder compensation. */
  progress: SharedValue<number>
  showDetails: boolean
  startSeek: (direction: SeekDirection) => void
  stopSeek: () => void
  styles: ReturnType<typeof createStyles>
  tapSeek: (direction: SeekDirection) => void
}) => {
  const pressStartRef = useRef<{ x: number; y: number } | null>(null)
  const { fontScale, height: windowHeight, width: windowWidth } = usePlayerWindowSize()
  const bottomPadding = useBarBottomPadding()
  // Fitted cover slot, height-capped and band-centred like the persistent cover.
  const fit = getFullscreenArtworkFit({
    fontScale,
    insetsLeft: insets.left,
    insetsRight: insets.right,
    insetsTop: insets.top,
    middleAreaHeight: getFullscreenMiddleArea(
      { height: windowHeight, width: windowWidth },
      bottomPadding,
      fontScale,
    ).height,
    wide: isWide,
    width: windowWidth,
  })
  // Staged-invisible middle area (tap surface + edge seek zones) must not
  // intercept pointer events on the collapsed pill it overlaps on web.
  const inertProps = useExpandFocusInert()
  // Centered per-axis inverse around the measured placeholder's own centre
  // (the middle-area centre): its visual square and position stay unscaled
  // while the container transforms around it.
  const compensationStyle = useExpandInverseScaleStyle(progress)

  if (showDetails)
    return <DetailsOverlay audio={audio} styles={styles} insets={insets} onClose={onCloseDetails} />

  return (
    <View {...inertProps} style={styles.spacer}>
      <Pressable
        tabIndex={-1}
        focusable={false}
        testID='player-middle-area-tap'
        style={StyleSheet.absoluteFill}
        onPressIn={event => {
          pressStartRef.current = { x: event.nativeEvent.pageX, y: event.nativeEvent.pageY }
        }}
        onPress={event => {
          // On web RNGH never cancels the RNW press, so a pointer-up after a
          // swipe-down still emits click; swallow presses that moved with the pan.
          // A real tap never drifts; swallow presses that moved with the pan.
          const start = pressStartRef.current
          pressStartRef.current = null

          if (start) {
            const drift = Math.hypot(
              event.nativeEvent.pageX - start.x,
              event.nativeEvent.pageY - start.y,
            )
            if (drift > MAX_TAP_DRIFT_PX) return
          }

          hapticLight()
          void onTogglePlay()
        }}
      />
      {/* The shared morph layer owns the artwork at every rest state, so this
          block only reserves the measured square slot. */}
      <Animated.View pointerEvents='none' style={[styles.fullscreenArtworkWrapper, artworkStyle]}>
        <Animated.View
          style={[
            styles.fullscreenArtwork,
            isWide && styles.fullscreenArtworkWide,
            {
              height: fit.size,
              left: fit.left - (isWide ? getWidePlayerComposition(windowWidth).offsetX : 0),
              position: 'absolute',
              top: fit.top,
              width: fit.size,
            },
            compensationStyle,
          ]}
        />
      </Animated.View>
      <PlayerEdgeSeekZones tapSeek={tapSeek} stopSeek={stopSeek} startSeek={startSeek} />
    </View>
  )
}
