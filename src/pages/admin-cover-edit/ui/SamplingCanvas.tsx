import { StyleSheet, View } from 'react-native'
import { type SharedValue } from 'react-native-reanimated'
import { type PixelPoint, type SamplingBuffer, type SamplingMode } from '../lib/samplingBuffer'
import { type Rect } from '../lib/samplingGeometry'
import { EyedropperLayer } from './EyedropperLayer'
import { SamplingImage } from './SamplingImage'
import { ZoomScrollbars } from './ZoomScrollbars'

/**
 * The fullscreen sampling canvas: the contain frame can be scaled beyond its 1×
 * bounds and panned across the whole screen, while the sampling gesture, the
 * floating square and the scrollbars work in screen coordinates. Only the
 * screen clips the drawn image — not the contain frame.
 * @param props - Displayed region, screen size, scroll state and sampling handlers.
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
 * @param props.zoomScale - Target scale of the current step, for bar visibility.
 * @param props.scrollbars - Whether the zoom scrollbars are visible.
 * @param props.screenHeight - Screen height.
 * @param props.screenWidth - Screen width.
 * @param props.uri - Original cover URI.
 * @param props.zoom - Current zoom scale shared with the image.
 * @param props.zoomIslandDodge - Horizontal dodge offset of the bottom island.
 * @param props.zoomIslandRect - Screen bounds of the bottom zoom island.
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
  screenHeight,
  screenWidth,
  scrollbars,
  uri,
  zoom,
  zoomIslandDodge,
  zoomIslandRect,
  zoomScale,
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
  screenHeight: number
  screenWidth: number
  scrollbars: boolean
  uri: string
  zoom: SharedValue<number>
  zoomIslandDodge: SharedValue<number>
  zoomIslandRect: Rect
  zoomScale: number
}) => (
  <View style={StyleSheet.absoluteFill}>
    <SamplingImage
      uri={uri}
      mode={mode}
      zoom={zoom}
      panX={panX}
      panY={panY}
      rect={rect}
      buffer={buffer}
    />
    <EyedropperLayer
      zoom={zoom}
      panX={panX}
      panY={panY}
      rect={rect}
      dodge={dodge}
      buffer={buffer}
      sample={sample}
      islandHome={islandHome}
      screenWidth={screenWidth}
      screenHeight={screenHeight}
      initialColor={initialColor}
      onColorChange={onColorChange}
      zoomIslandRect={zoomIslandRect}
      zoomIslandDodge={zoomIslandDodge}
    />
    {scrollbars ? (
      <ZoomScrollbars
        zoom={zoom}
        panX={panX}
        panY={panY}
        zoomScale={zoomScale}
        islandRect={islandHome}
        contentWidth={rect.width}
        contentHeight={rect.height}
        viewportWidth={screenWidth}
        viewportHeight={screenHeight}
        zoomIslandRect={zoomIslandRect}
      />
    ) : null}
  </View>
)
