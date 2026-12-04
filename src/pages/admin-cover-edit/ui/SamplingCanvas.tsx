import { StyleSheet, View } from 'react-native'
import { type SharedValue } from 'react-native-reanimated'
import { type PixelPoint, type SamplingBuffer, type SamplingMode } from '../lib/samplingBuffer'
import { type Rect } from '../lib/samplingGeometry'
import { EyedropperLayer } from './EyedropperLayer'
import { SamplingImage } from './SamplingImage'
import { ZoomScrollbars } from './ZoomScrollbars'

/**
 * The contain-fitted cover frame of the fullscreen sampling overlay: the zoomed
 * image, the sampling gesture layer above it and the scrollbars once zoomed.
 * Clips both the strip mode's bottom-aligned image and the scaled content.
 * @param props - Displayed region, scroll state and sampling handlers.
 * @param props.buffer - Buffer describing the displayed region.
 * @param props.dodge - 0 when the finger is away from the sampling island.
 * @param props.initialColor - Color shown before the first sample.
 * @param props.islandHome - Home bounds of the sampling island in screen space.
 * @param props.mode - Whole image or the bottom strip.
 * @param props.onColorChange - Receives every shown color.
 * @param props.panX - Horizontal pan offset shared with the image.
 * @param props.panY - Vertical pan offset shared with the image.
 * @param props.rect - Contain-fitted frame in screen coordinates.
 * @param props.sample - Precise 1×1 sampler used on release.
 * @param props.scrollbars - Whether the zoom scrollbars are visible.
 * @param props.uri - Original cover URI.
 * @param props.zoom - Current zoom scale shared with the image.
 */
export const SamplingCanvas = ({
  buffer,
  dodge,
  initialColor,
  islandHome,
  mode,
  onColorChange,
  panX,
  panY,
  rect,
  sample,
  scrollbars,
  uri,
  zoom,
}: {
  buffer: SamplingBuffer
  dodge: SharedValue<number>
  initialColor: string
  islandHome: Rect
  mode: SamplingMode
  onColorChange: (color: string) => void
  panX: SharedValue<number>
  panY: SharedValue<number>
  rect: Rect
  sample: (pixel: PixelPoint) => Promise<null | string>
  scrollbars: boolean
  uri: string
  zoom: SharedValue<number>
}) => (
  <View
    style={[
      styles.frame,
      { height: rect.height, left: rect.left, top: rect.top, width: rect.width },
    ]}
  >
    <SamplingImage
      uri={uri}
      mode={mode}
      zoom={zoom}
      panX={panX}
      panY={panY}
      buffer={buffer}
      width={rect.width}
    />
    <EyedropperLayer
      zoom={zoom}
      panX={panX}
      panY={panY}
      dodge={dodge}
      buffer={buffer}
      sample={sample}
      islandHome={islandHome}
      imageOffsetY={rect.top}
      imageOffsetX={rect.left}
      containerWidth={rect.width}
      initialColor={initialColor}
      onColorChange={onColorChange}
      containerHeight={rect.height}
    />
    {scrollbars ? (
      <ZoomScrollbars
        zoom={zoom}
        panX={panX}
        panY={panY}
        containerWidth={rect.width}
        containerHeight={rect.height}
      />
    ) : null}
  </View>
)

const styles = StyleSheet.create({
  frame: { overflow: 'hidden', position: 'absolute' },
})
