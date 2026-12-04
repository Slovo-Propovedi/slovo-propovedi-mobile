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
import { useLiveSampling } from '../lib/useLiveSampling'
import { samplingStyles } from './samplingStyles'

const FALLBACK_COLOR = '#ffffff'
const DODGE_DURATION = 160

// Fullscreen sampling surface: the floating color square dodges the finger's
// top-left corner, while the pan worklet also tells the sampling island when the
// finger is on its home rect so the whole capsule can slide out of the way. The
// current zoom scale and scrollbar pan travel with every touch so the pixel is
// read through the displayed transform; the square itself stays in screen
// space.
export const EyedropperLayer = ({
  buffer,
  containerHeight,
  containerWidth,
  dodge,
  imageOffsetX,
  imageOffsetY,
  initialColor,
  islandHome,
  onColorChange,
  panX,
  panY,
  sample,
  zoom,
}: {
  buffer: SamplingBuffer
  containerHeight: number
  containerWidth: number
  dodge: SharedValue<number>
  imageOffsetX: number
  imageOffsetY: number
  initialColor: string
  islandHome: Rect
  onColorChange: (color: string) => void
  panX: SharedValue<number>
  panY: SharedValue<number>
  sample: (pixel: PixelPoint) => Promise<null | string>
  zoom: SharedValue<number>
}) => {
  const squareLeft = useSharedValue(0)
  const squareTop = useSharedValue(0)
  const color = useSharedValue(initialColor || FALLBACK_COLOR)
  const hasFinger = useSharedValue(0)
  const { finish, move } = useLiveSampling({
    buffer,
    color,
    containerHeight,
    containerWidth,
    onColorChange,
    sample,
  })

  /* eslint-disable react-hooks/immutability -- intentional: gesture worklets mutate shared values; never during render */
  const track = (x: number, y: number) => {
    'worklet'
    const origin = squareOriginFor(x, y, SQUARE_SIZE, SQUARE_SIZE, containerWidth, containerHeight)

    squareLeft.value = origin.left
    squareTop.value = origin.top
    hasFinger.value = 1

    const overIsland = pointInRect(x + imageOffsetX, y + imageOffsetY, islandHome)
    const nextDodge = overIsland ? 1 : 0
    if (dodge.value !== nextDodge) dodge.value = withTiming(nextDodge, { duration: DODGE_DURATION })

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
