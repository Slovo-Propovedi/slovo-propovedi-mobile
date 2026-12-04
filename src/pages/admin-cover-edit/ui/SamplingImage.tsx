import { Image } from 'expo-image'
import { StyleSheet } from 'react-native'
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated'
import { type SamplingBuffer, type SamplingMode } from '../lib/samplingBuffer'

const IMAGE_LABEL = 'Обложка'
const STRIP_LABEL = 'Нижняя полоса обложки'

/**
 * The displayed cover inside the sampling overlay. In strip mode the original
 * image is bottom-aligned and clipped to the frame, so only the cover's bottom
 * tenth is visible; the zoom transform scales the frame's content from its
 * centre and the scrollbars translate it.
 * @param props - Image source, displayed region, zoom and pan.
 * @param props.buffer - Buffer describing the displayed region.
 * @param props.mode - Whole image or the bottom strip.
 * @param props.panX - Horizontal pan offset from the scrollbars.
 * @param props.panY - Vertical pan offset from the scrollbars.
 * @param props.uri - Original cover URI (kept at full resolution for display).
 * @param props.width - Displayed region width.
 * @param props.zoom - Current scale, shared with the sampling worklet.
 */
export const SamplingImage = ({
  buffer,
  mode,
  panX,
  panY,
  uri,
  width,
  zoom,
}: {
  buffer: SamplingBuffer
  mode: SamplingMode
  panX: SharedValue<number>
  panY: SharedValue<number>
  uri: string
  width: number
  zoom: SharedValue<number>
}) => {
  // `sourceTop` is zero for the full image; for a strip it is the distance to
  // the crop, so the full image keeps the same pixels-per-point scale.
  const imageHeight =
    buffer.sourceWidth > 0
      ? ((buffer.sourceTop + buffer.sourceHeight) / buffer.sourceWidth) * width
      : 0
  const zoomStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: panX.value }, { translateY: panY.value }, { scale: zoom.value }],
  }))

  return (
    <Animated.View style={[StyleSheet.absoluteFill, zoomStyle]}>
      <Image
        source={{ uri }}
        contentFit='fill'
        style={[styles.image, { height: imageHeight, width }]}
        accessibilityLabel={mode === 'strip' ? STRIP_LABEL : IMAGE_LABEL}
      />
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  image: { bottom: 0, left: 0, position: 'absolute' },
})
