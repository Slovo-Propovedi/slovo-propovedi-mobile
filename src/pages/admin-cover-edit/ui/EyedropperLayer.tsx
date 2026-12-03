import { useCallback, useRef } from 'react'
import { View } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { COLORS } from 'shared/ui/theme'
import {
  type PixelPoint,
  pointToImagePixel,
  readBufferColor,
  type SamplingBuffer,
} from '../lib/samplingBuffer'
import { styles } from './styles'

const RECT_OFFSET = 27
const FALLBACK_COLOR = '#ffffff'

export const EyedropperLayer = ({
  buffer,
  containerHeight,
  containerWidth,
  onSampled,
  sample,
}: {
  buffer: SamplingBuffer
  containerHeight: number
  containerWidth: number
  onSampled: (color: string) => void
  sample: (pixel: PixelPoint) => Promise<null | string>
}) => {
  const rectX = useSharedValue(0)
  const rectY = useSharedValue(0)
  const color = useSharedValue(FALLBACK_COLOR)
  const lastPoint = useRef<null | PixelPoint>(null)

  const handleMove = useCallback(
    (x: number, y: number) => {
      const livePixel = pointToImagePixel(
        {
          containerHeight,
          containerWidth,
          imageHeight: buffer.height,
          imageWidth: buffer.width,
        },
        { x, y },
      )
      lastPoint.current = pointToImagePixel(
        {
          containerHeight,
          containerWidth,
          imageHeight: buffer.sourceHeight,
          imageWidth: buffer.sourceWidth,
        },
        { x, y },
      )
      if (!livePixel) return

      const hex = readBufferColor(buffer, livePixel)
      // eslint-disable-next-line react-hooks/immutability -- Reanimated shared value: intentional .value mutation outside render
      if (hex) color.value = hex
    },
    [buffer, color, containerHeight, containerWidth],
  )

  const handleRelease = useCallback(async () => {
    const pixel = lastPoint.current
    if (!pixel) return

    const hex = await sample(pixel)
    if (hex) onSampled(hex)
  }, [onSampled, sample])

  const finishSampling = useCallback(() => {
    void handleRelease()
  }, [handleRelease])

  /* eslint-disable react-hooks/refs -- intentional: gesture callbacks read the last-touch ref and mutate shared values; never during render */
  const pan = Gesture.Pan()
    .minDistance(0)
    .shouldCancelWhenOutside(false)
    .onBegin(event => {
      'worklet'
      rectX.value = event.x
      rectY.value = event.y
      scheduleOnRN(handleMove, event.x, event.y)
    })
    .onUpdate(event => {
      'worklet'
      rectX.value = event.x
      rectY.value = event.y
      scheduleOnRN(handleMove, event.x, event.y)
    })
    .onEnd(() => {
      'worklet'
      scheduleOnRN(finishSampling)
    })
  /* eslint-enable react-hooks/refs -- end of the intentional gesture callback block */

  const swatchStyle = useAnimatedStyle(() => ({
    backgroundColor: color.value,
    left: rectX.value - RECT_OFFSET,
    top: rectY.value - RECT_OFFSET,
  }))

  return (
    <GestureDetector gesture={pan}>
      <View style={styles.eyedropperLayer}>
        <Animated.View
          pointerEvents='none'
          style={[styles.floatingSwatch, { borderColor: COLORS.white }, swatchStyle]}
        />
      </View>
    </GestureDetector>
  )
}
