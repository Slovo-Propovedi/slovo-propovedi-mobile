import { Image } from 'expo-image'
import { useEffect } from 'react'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { FullscreenOverlay } from './FullscreenOverlay'
import { overlayStyles } from './overlayStyles'

const MIN_SCALE = 1
const MAX_SCALE = 4
const DOUBLE_TAP_SCALE = 2
const IMAGE_LABEL = 'Обложка'

export const CoverZoomViewer = ({
  onClose,
  uri,
  visible,
}: {
  onClose: () => void
  uri: string
  visible: boolean
}) => {
  const scale = useSharedValue(1)
  const translateX = useSharedValue(0)
  const translateY = useSharedValue(0)

  /* eslint-disable react-hooks/immutability -- Reanimated shared values are intentionally mutated in the reset effect and gesture worklets */
  useEffect(() => {
    if (!visible) return

    scale.value = 1
    translateX.value = 0
    translateY.value = 0
  }, [scale, translateX, translateY, visible])

  const pinch = Gesture.Pinch().onUpdate(event => {
    'worklet'
    scale.value = Math.min(MAX_SCALE, Math.max(MIN_SCALE, event.scale))
  })

  const pan = Gesture.Pan().onUpdate(event => {
    'worklet'
    if (scale.value <= MIN_SCALE) return
    translateX.value = event.translationX
    translateY.value = event.translationY
  })

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      'worklet'
      const nextScale = scale.value > MIN_SCALE ? MIN_SCALE : DOUBLE_TAP_SCALE
      scale.value = withTiming(nextScale)
      if (nextScale === MIN_SCALE) {
        translateX.value = withTiming(0)
        translateY.value = withTiming(0)
      }
    })

  const singleTap = Gesture.Tap().onEnd(() => {
    'worklet'
    scheduleOnRN(onClose)
  })
  /* eslint-enable react-hooks/immutability -- end of the intentional shared-value mutation block */

  const imageStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }))

  return (
    <FullscreenOverlay visible={visible} onClose={onClose}>
      <GestureDetector
        gesture={Gesture.Simultaneous(pinch, pan, Gesture.Exclusive(doubleTap, singleTap))}
      >
        <Animated.View testID='cover-zoom-canvas' style={[overlayStyles.canvas, imageStyle]}>
          <Image
            source={{ uri }}
            contentFit='contain'
            style={overlayStyles.image}
            accessibilityLabel={IMAGE_LABEL}
          />
        </Animated.View>
      </GestureDetector>
    </FullscreenOverlay>
  )
}
