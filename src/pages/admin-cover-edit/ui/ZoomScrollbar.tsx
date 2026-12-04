import { StyleSheet } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Animated, {
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated'
import { GlassSurface } from 'shared/ui'
import { RADIUSES, useTheme, withAlpha } from 'shared/ui/theme'
import { type Rect } from '../lib/samplingGeometry'
import { panForThumbDrag, SCROLLBAR_THICKNESS, scrollThumbGeometry } from '../lib/scrollbarGeometry'

// The slop extends along the track only: RNGH records the topmost detector
// under the touch and stops there, so a halo reaching across the bar would
// swallow sampling touches next to it. The bar itself is 12 pt thick, so the
// cross-axis target is already comfortable without a halo.
const SLOP_ALONG_BAR = 16
const VERTICAL_HIT_SLOP = { bottom: SLOP_ALONG_BAR, left: 0, right: 0, top: SLOP_ALONG_BAR }
const HORIZONTAL_HIT_SLOP = { bottom: 0, left: SLOP_ALONG_BAR, right: SLOP_ALONG_BAR, top: 0 }
// The bars float over arbitrary artwork, so the pairing flips with the image
// backdrop: the track is the theme ink (black on white, white on black) and the
// thumb is the islands' glass surface, whose tint is light in the light theme
// and dark in the dark one. The thumb thus always contrasts with the track.
const TRACK_ALPHA = 0.45

/**
 * One custom scrollbar of the sampling overlay: a chunky track whose draggable
 * thumb mirrors the visible viewport of the zoomed image. The gesture owns only
 * its own axis, so the two bars never fight the sampling pan.
 * @param props - Scroll axis, scroll state and track rect.
 * @param props.axis - Vertical bar on the right or horizontal bar at the bottom.
 * @param props.contentLength - Unscaled contain-frame length on the axis.
 * @param props.pan - Pan offset shared with the image on this axis.
 * @param props.track - Screen rect of the track (already clear of both islands).
 * @param props.viewportLength - Screen length on the axis.
 * @param props.zoom - Current zoom scale shared with the image.
 */
export const ZoomScrollbar = ({
  axis,
  contentLength,
  pan,
  track,
  viewportLength,
  zoom,
}: {
  axis: 'horizontal' | 'vertical'
  contentLength: number
  pan: SharedValue<number>
  track: Rect
  viewportLength: number
  zoom: SharedValue<number>
}) => {
  const { currentTheme, isLight } = useTheme()
  const start = useSharedValue(0)
  const isVertical = axis === 'vertical'
  const trackLength = isVertical ? track.height : track.width
  const trackColor = withAlpha(currentTheme.text, TRACK_ALPHA)

  /* eslint-disable react-hooks/immutability -- intentional: gesture worklets mutate shared values; never during render */
  const drag = Gesture.Pan()
    // Activate on touch-down: the default recognition distance is already part
    // of translationX/Y at activation, so the thumb would jump by it.
    .minDistance(0)
    .hitSlop(isVertical ? VERTICAL_HIT_SLOP : HORIZONTAL_HIT_SLOP)
    .onStart(() => {
      'worklet'
      start.value = pan.value
    })
    .onUpdate(event => {
      'worklet'
      const delta = isVertical ? event.translationY : event.translationX
      pan.value = panForThumbDrag(
        start.value,
        delta,
        contentLength,
        viewportLength,
        trackLength,
        zoom.value,
      )
    })
  /* eslint-enable react-hooks/immutability -- end of the intentional gesture callback block */

  const thumbStyle = useAnimatedStyle(() => {
    const { offset, size } = scrollThumbGeometry(
      pan.value,
      contentLength,
      viewportLength,
      trackLength,
      zoom.value,
    )

    return isVertical
      ? { height: size, transform: [{ translateY: offset }] }
      : { transform: [{ translateX: offset }], width: size }
  })

  return (
    <GestureDetector gesture={drag}>
      <Animated.View
        accessibilityElementsHidden
        testID={`zoom-scrollbar-${axis}`}
        importantForAccessibility='no-hide-descendants'
        style={[styles.track, track, { backgroundColor: trackColor }]}
      >
        <Animated.View
          style={[
            styles.thumb,
            isVertical ? styles.thumbVertical : styles.thumbHorizontal,
            thumbStyle,
          ]}
        >
          <GlassSurface isLight={isLight} blurTarget={null} radius={RADIUSES.round} />
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  )
}

const styles = StyleSheet.create({
  thumb: {
    borderRadius: SCROLLBAR_THICKNESS / 2,
    left: 0,
    position: 'absolute',
    top: 0,
  },
  thumbHorizontal: { height: SCROLLBAR_THICKNESS },
  thumbVertical: { width: SCROLLBAR_THICKNESS },
  track: { borderRadius: SCROLLBAR_THICKNESS / 2, overflow: 'hidden', position: 'absolute' },
})
