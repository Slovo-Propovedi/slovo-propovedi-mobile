import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Animated, { type SharedValue, useSharedValue, withTiming } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { type PixelPoint, type SamplingBuffer } from '../lib/samplingBuffer'
import { DODGE_DURATION, islandDodgeTargets, resetIslandDodges } from '../lib/samplingDodge'
import {
  pointInRect,
  type Rect,
  SAMPLING_MARGIN,
  SQUARE_SIZE,
  squareOriginFor,
} from '../lib/samplingGeometry'
import { unzoomPoint } from '../lib/samplingZoom'
import { useLiveSampling } from '../lib/useLiveSampling'
import { SamplingSquare } from './SamplingSquare'
import { samplingStyles } from './samplingStyles'

const FALLBACK_COLOR = '#ffffff'

// Fullscreen sampling surface: the floating square and the two glass islands
// dodge the finger, while scale and pan travel with every touch so the pixel is
// read through the displayed transform. Only touches inside the DRAWN image are
// sampled, so only those dodge the islands; letterbox and off-band points are
// backdrop, never a colour source.
export const EyedropperLayer = ({
  buffer,
  dodge,
  initialColor,
  islandHome,
  onColorChange,
  panX,
  panY,
  rect,
  sample,
  screenHeight,
  screenWidth,
  zoom,
  zoomIslandDodge,
  zoomIslandRect,
}: {
  buffer: SamplingBuffer
  dodge: SharedValue<number>
  initialColor: string
  islandHome: Rect
  onColorChange: (color: string) => void
  panX: SharedValue<number>
  panY: SharedValue<number>
  rect: Rect
  sample: (pixel: PixelPoint) => Promise<null | string>
  screenHeight: number
  screenWidth: number
  zoom: SharedValue<number>
  zoomIslandDodge: SharedValue<number>
  zoomIslandRect: Rect
}) => {
  const squareLeft = useSharedValue(0)
  const squareTop = useSharedValue(0)
  const color = useSharedValue(initialColor || FALLBACK_COLOR)
  const hasFinger = useSharedValue(0)
  const { finish, move } = useLiveSampling({
    buffer,
    color,
    containerHeight: screenHeight,
    containerWidth: screenWidth,
    onColorChange,
    sample,
  })

  /* eslint-disable react-hooks/immutability -- intentional: gesture worklets mutate shared values; never during render */
  const track = (x: number, y: number) => {
    'worklet'
    const origin = squareOriginFor(x, y, SQUARE_SIZE, SQUARE_SIZE, screenWidth, screenHeight)
    // Below full coverage the letterbox is plain backdrop: hide the square
    // there and never sample it.
    const point = unzoomPoint({ x, y }, { x: screenWidth / 2, y: screenHeight / 2 }, zoom.value, {
      x: panX.value,
      y: panY.value,
    })
    const overImage = pointInRect(point.x, point.y, rect)

    squareLeft.value = origin.left
    squareTop.value = origin.top
    hasFinger.value = overImage ? 1 : 0

    // Both islands dodge only over the drawn image: a backdrop touch has
    // nothing to sample, so there they target home; recomputed every move.
    const { top, zoom: nextZoomDodge } = islandDodgeTargets(
      x,
      y,
      overImage,
      islandHome,
      zoomIslandRect,
      screenWidth,
      SAMPLING_MARGIN,
    )
    if (dodge.value !== top) dodge.value = withTiming(top, { duration: DODGE_DURATION })
    if (zoomIslandDodge.value !== nextZoomDodge)
      zoomIslandDodge.value = withTiming(nextZoomDodge, { duration: DODGE_DURATION })

    // Always forward the touch: an off-image position clears the JS last point,
    // so a release on the backdrop cannot commit a stale sample.
    scheduleOnRN(move, x, y, zoom.value, panX.value, panY.value)
  }

  const pan = Gesture.Pan()
    .minDistance(0)
    .shouldCancelWhenOutside(false)
    .onBegin(event => {
      'worklet'
      track(event.x, event.y)
    })
    .onUpdate(event => {
      'worklet'
      track(event.x, event.y)
    })
    .onEnd(() => {
      'worklet'
      resetIslandDodges(dodge, zoomIslandDodge)
      scheduleOnRN(finish)
    })
  /* eslint-enable react-hooks/immutability -- end of the intentional gesture callback block */

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={samplingStyles.layer}>
        <SamplingSquare color={color} top={squareTop} left={squareLeft} opacity={hasFinger} />
      </Animated.View>
    </GestureDetector>
  )
}
