import { Image } from 'expo-image'
import { useEffect } from 'react'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'
import { FullscreenOverlay } from './FullscreenOverlay'
import { overlayStyles } from './overlayStyles'

const MIN_SCALE = 1
const MAX_SCALE = 4
const DOUBLE_TAP_SCALE = 2
const COVER_LABEL = 'Обложка'

/**
 * Fullscreen zoomable image: pinch to scale, drag to pan once zoomed, double tap
 * toggles 1×/2×. Close is explicit only — the glass X or Escape on web — so a
 * tap on the image never dismisses the view. Shared by the cover viewer and the
 * BlurHash fullscreen preview, which only differ in their source and label.
 * @param props - Image source, accessibility label and close handler.
 * @param props.imageLabel - Accessible name of the shown image.
 * @param props.onClose - Closes the viewer; also wired to the Escape key on web.
 * @param props.uri - Image URL or data URI.
 * @param props.visible - Whether the fullscreen modal is shown.
 */
export const CoverZoomViewer = ({
  imageLabel = COVER_LABEL,
  onClose,
  uri,
  visible,
}: {
  imageLabel?: string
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
      <GestureDetector gesture={Gesture.Simultaneous(pinch, pan, doubleTap)}>
        <Animated.View testID='cover-zoom-canvas' style={[overlayStyles.canvas, imageStyle]}>
          <Image
            source={{ uri }}
            contentFit='contain'
            style={overlayStyles.image}
            accessibilityLabel={imageLabel}
          />
        </Animated.View>
      </GestureDetector>
    </FullscreenOverlay>
  )
}
