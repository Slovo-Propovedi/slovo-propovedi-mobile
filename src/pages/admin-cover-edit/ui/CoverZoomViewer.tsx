import { Image } from 'expo-image'
import { useEffect, useState } from 'react'
import { useWindowDimensions } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { containRect } from '../lib/samplingGeometry'
import { createZoomGestureHandlers } from '../lib/zoomGestures'
import { FullscreenOverlay } from './FullscreenOverlay'
import { overlayStyles } from './overlayStyles'
import { ZoomScrollbars } from './ZoomScrollbars'

const COVER_LABEL = 'Обложка'

/**
 * Fullscreen zoomable image: pinch to scale, drag to pan once zoomed, double tap
 * toggles 1×/2×. Consecutive gestures continue from the current scale and
 * offset. Custom scrollbars appear once the image overflows the screen. Close is
 * explicit only — the glass X or Escape on web — so a tap on the image never
 * dismisses the view. Shared by the cover viewer and the BlurHash fullscreen
 * preview, which only differ in their source and label.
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
  const pinchStartScale = useSharedValue(1)
  const panStartX = useSharedValue(0)
  const panStartY = useSharedValue(0)
  const { height: viewportHeight, width: viewportWidth } = useWindowDimensions()
  const { bottom: bottomInset, top: topInset } = useSafeAreaInsets()
  const [displayedScale, setDisplayedScale] = useState(1)
  const [imageSize, setImageSize] = useState<{ height: number; width: number } | null>(null)
  const [lastVisible, setLastVisible] = useState(visible)
  const content = imageSize
    ? containRect(viewportWidth, viewportHeight, imageSize.width, imageSize.height)
    : null

  // Reopening starts from 1× even if the previous view was closed while zoomed.
  if (visible !== lastVisible) {
    setLastVisible(visible)
    if (visible) setDisplayedScale(1)
  }

  useEffect(() => {
    if (!visible) return

    scale.value = 1
    translateX.value = 0
    translateY.value = 0
  }, [scale, translateX, translateY, visible])

  const handlers = createZoomGestureHandlers({
    contentHeight: content?.height ?? 0,
    contentWidth: content?.width ?? 0,
    onScaleSettled: setDisplayedScale,
    state: { panStartX, panStartY, pinchStartScale, scale, translateX, translateY },
    viewportHeight,
    viewportWidth,
  })

  const pinch = Gesture.Pinch()
    .onStart(handlers.onPinchStart)
    .onUpdate(event => handlers.onPinchUpdate(event.scale))
    .onEnd(handlers.onPinchEnd)

  const pan = Gesture.Pan()
    .onStart(handlers.onPanStart)
    .onUpdate(event => handlers.onPanUpdate(event.translationX, event.translationY))

  const doubleTap = Gesture.Tap().numberOfTaps(2).onEnd(handlers.onDoubleTap)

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
            onLoad={event => {
              const { height, width } = event.source
              if (height > 0 && width > 0) setImageSize({ height, width })
            }}
          />
        </Animated.View>
      </GestureDetector>
      {content ? (
        <ZoomScrollbars
          zoom={scale}
          panX={translateX}
          panY={translateY}
          topInset={topInset}
          bottomInset={bottomInset}
          zoomScale={displayedScale}
          contentWidth={content.width}
          viewportWidth={viewportWidth}
          contentHeight={content.height}
          viewportHeight={viewportHeight}
        />
      ) : null}
    </FullscreenOverlay>
  )
}
