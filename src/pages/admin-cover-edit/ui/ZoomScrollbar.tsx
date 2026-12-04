import { StyleSheet } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Animated, {
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated'
import { useTheme, withAlpha } from 'shared/ui/theme'
import { panForThumbDrag, scrollThumbGeometry } from '../lib/scrollbarGeometry'

const BAR_EDGE = 10
const BAR_THICKNESS = 6
// The slop extends along the track only: RNGH records the topmost detector
// under the touch and stops there, so a halo reaching across the bar would
// swallow sampling touches next to the frame edge.
const SLOP_ALONG_BAR = 16
const VERTICAL_HIT_SLOP = { bottom: SLOP_ALONG_BAR, left: 0, right: 0, top: SLOP_ALONG_BAR }
const HORIZONTAL_HIT_SLOP = { bottom: 0, left: SLOP_ALONG_BAR, right: SLOP_ALONG_BAR, top: 0 }
const TRACK_ALPHA = 0.25
const THUMB_ALPHA = 0.75

/**
 * One custom scrollbar of the sampling overlay: a thin track whose draggable
 * thumb mirrors the visible viewport of the zoomed frame. The gesture owns
 * only its own axis, so the two bars never fight the sampling pan.
 * @param props - Scroll axis, scroll state and track size.
 * @param props.axis - Vertical bar on the right or horizontal bar at the bottom.
 * @param props.contentLength - Displayed frame length on the axis.
 * @param props.pan - Pan offset shared with the image on this axis.
 * @param props.trackLength - Length of the scrollbar track.
 * @param props.zoom - Current zoom scale shared with the image.
 */
export const ZoomScrollbar = ({
  axis,
  contentLength,
  pan,
  trackLength,
  zoom,
}: {
  axis: 'horizontal' | 'vertical'
  contentLength: number
  pan: SharedValue<number>
  trackLength: number
  zoom: SharedValue<number>
}) => {
  const { currentTheme } = useTheme()
  const start = useSharedValue(0)
  const isVertical = axis === 'vertical'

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
      pan.value = panForThumbDrag(start.value, delta, contentLength, trackLength, zoom.value)
    })
  /* eslint-enable react-hooks/immutability -- end of the intentional gesture callback block */

  const thumbStyle = useAnimatedStyle(() => {
    const { offset, size } = scrollThumbGeometry(pan.value, contentLength, trackLength, zoom.value)

    return isVertical
      ? { height: size, transform: [{ translateY: offset }] }
      : { transform: [{ translateX: offset }], width: size }
  })

  const trackColor = withAlpha(currentTheme.text, TRACK_ALPHA)
  const thumbColor = withAlpha(currentTheme.icon, THUMB_ALPHA)
  const sizeStyle = isVertical ? { height: trackLength } : { width: trackLength }

  return (
    <GestureDetector gesture={drag}>
      <Animated.View
        accessibilityElementsHidden
        importantForAccessibility='no-hide-descendants'
        style={[
          styles.track,
          isVertical ? styles.trackVertical : styles.trackHorizontal,
          sizeStyle,
          { backgroundColor: trackColor },
        ]}
      >
        <Animated.View
          style={[
            styles.thumb,
            isVertical ? styles.thumbVertical : styles.thumbHorizontal,
            { backgroundColor: thumbColor },
            thumbStyle,
          ]}
        />
      </Animated.View>
    </GestureDetector>
  )
}

const styles = StyleSheet.create({
  thumb: {
    borderRadius: BAR_THICKNESS / 2,
    left: 0,
    position: 'absolute',
    top: 0,
  },
  thumbHorizontal: { height: BAR_THICKNESS },
  thumbVertical: { width: BAR_THICKNESS },
  track: {
    borderRadius: BAR_THICKNESS / 2,
    overflow: 'hidden',
    position: 'absolute',
  },
  trackHorizontal: { bottom: BAR_EDGE, height: BAR_THICKNESS, left: BAR_EDGE },
  trackVertical: { right: BAR_EDGE, top: BAR_EDGE, width: BAR_THICKNESS },
})
