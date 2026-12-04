import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Animated, {
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { COLORS } from 'shared/ui/theme'
import { type PixelPoint, type SamplingBuffer } from '../lib/samplingBuffer'
import { pointInRect, type Rect, SQUARE_SIZE, squareOriginFor } from '../lib/samplingGeometry'
import { unzoomPoint } from '../lib/samplingZoom'
import { useLiveSampling } from '../lib/useLiveSampling'
import { samplingStyles } from './samplingStyles'

const FALLBACK_COLOR = '#ffffff'
const DODGE_DURATION = 160

// Fullscreen sampling surface: the floating color square dodges the finger's
// top-left corner, while the pan worklet also tells the sampling island when the
// finger is on its home rect so the whole capsule can slide out of the way. The
// current zoom scale and scrollbar pan travel with every touch so the pixel is
// read through the displayed transform; both the square and the gesture work in
// screen coordinates, so the square flips at the screen edges rather than the
// contain frame. The square only appears while the touch maps inside the DRAWN
// image: a letterbox or off-band point is backdrop, never a color source.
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
    // Under the overflow model the image can cover the whole screen, but below
    // full coverage the letterbox is plain backdrop. Only a point that maps back
    // inside the DRAWN contain frame may read a pixel: hide the floating square
    // over the backdrop and never sample it.
    const point = unzoomPoint({ x, y }, { x: screenWidth / 2, y: screenHeight / 2 }, zoom.value, {
      x: panX.value,
      y: panY.value,
    })
    const overImage = pointInRect(point.x, point.y, rect)

    squareLeft.value = origin.left
    squareTop.value = origin.top
    hasFinger.value = overImage ? 1 : 0

    const overIsland = pointInRect(x, y, islandHome)
    const nextDodge = overIsland ? 1 : 0
    if (dodge.value !== nextDodge) dodge.value = withTiming(nextDodge, { duration: DODGE_DURATION })

    // Always forward the touch: the JS side clears its last point for an
    // off-image position, so a release on the backdrop cannot commit a stale
    // sample.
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
      scheduleOnRN(finish)
    })
  /* eslint-enable react-hooks/immutability -- end of the intentional gesture callback block */

  const swatchStyle = useAnimatedStyle(() => ({
    backgroundColor: color.value,
    left: squareLeft.value,
    opacity: hasFinger.value,
    top: squareTop.value,
  }))

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={samplingStyles.layer}>
        <Animated.View
          pointerEvents='none'
          style={[samplingStyles.square, { borderColor: COLORS.white }, swatchStyle]}
        />
      </Animated.View>
    </GestureDetector>
  )
}
