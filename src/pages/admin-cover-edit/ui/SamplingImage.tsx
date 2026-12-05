import { Image } from 'expo-image'
import { StyleSheet } from 'react-native'
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated'
import { type SamplingBuffer, type SamplingMode } from '../lib/samplingBuffer'
import { type Rect } from '../lib/samplingGeometry'

const IMAGE_LABEL = 'Обложка'
const STRIP_LABEL = 'Нижняя полоса обложки'

/**
 * The displayed cover inside the sampling overlay. The contain frame is scaled
 * from its centre and panned across the whole screen, so at zoom it grows past
 * its 1× bounds instead of staying clipped to the letterbox rectangle. In strip
 * mode the frame is the strip band and clips the bottom-aligned full image to
 * it, so zoom magnifies strip pixels only — exactly what the sampling buffer
 * covers.
 * @param props - Image source, contain frame, zoom and pan.
 * @param props.buffer - Buffer describing the displayed region.
 * @param props.mode - Whole image or the bottom strip.
 * @param props.panX - Horizontal pan offset from the scrollbars.
 * @param props.panY - Vertical pan offset from the scrollbars.
 * @param props.rect - Contain frame in screen coordinates.
 * @param props.uri - Original cover URI (kept at full resolution for display).
 * @param props.zoom - Current scale, shared with the sampling worklet.
 */
export const SamplingImage = ({
  buffer,
  mode,
  panX,
  panY,
  rect,
  uri,
  zoom,
}: {
  buffer: SamplingBuffer
  mode: SamplingMode
  panX: SharedValue<number>
  panY: SharedValue<number>
  rect: Rect
  uri: string
  zoom: SharedValue<number>
}) => {
  // `sourceTop` is zero for the full image; for a strip it is the distance to
  // the crop, so the full image keeps the same pixels-per-point scale.
  const imageHeight =
    buffer.sourceWidth > 0
      ? ((buffer.sourceTop + buffer.sourceHeight) / buffer.sourceWidth) * rect.width
      : 0
  const zoomStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: panX.value }, { translateY: panY.value }, { scale: zoom.value }],
  }))

  return (
    <Animated.View
      style={[
        styles.frame,
        { height: rect.height, left: rect.left, top: rect.top, width: rect.width },
        zoomStyle,
      ]}
    >
      <Image
        source={{ uri }}
        contentFit='fill'
        accessibilityLabel={mode === 'strip' ? STRIP_LABEL : IMAGE_LABEL}
        style={[styles.image, { height: imageHeight, width: rect.width }]}
      />
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden', position: 'absolute' },
  image: { bottom: 0, left: 0, position: 'absolute' },
})
