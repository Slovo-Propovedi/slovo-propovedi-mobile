import { StyleSheet, View } from 'react-native'
import { type SharedValue } from 'react-native-reanimated'
import { ZoomScrollbar } from './ZoomScrollbar'

const BAR_EDGE = 10

const trackLengthFor = (contentLength: number): number => Math.max(0, contentLength - 2 * BAR_EDGE)

/**
 * Custom scrollbars of the sampling overlay. The sampling pan owns the image
 * surface, so the zoomed frame is scrolled from two draggable thumbs instead: a
 * vertical bar on the right and a horizontal one at the bottom. Both reflect
 * the visible viewport and are hidden by the caller at 1×.
 * @param props - Scroll state and frame size.
 * @param props.containerHeight - Displayed frame height.
 * @param props.containerWidth - Displayed frame width.
 * @param props.panX - Horizontal pan offset shared with the image.
 * @param props.panY - Vertical pan offset shared with the image.
 * @param props.zoom - Current zoom scale shared with the image.
 */
export const ZoomScrollbars = ({
  containerHeight,
  containerWidth,
  panX,
  panY,
  zoom,
}: {
  containerHeight: number
  containerWidth: number
  panX: SharedValue<number>
  panY: SharedValue<number>
  zoom: SharedValue<number>
}) => (
  <View pointerEvents='box-none' style={StyleSheet.absoluteFill}>
    <ZoomScrollbar
      pan={panY}
      zoom={zoom}
      axis='vertical'
      contentLength={containerHeight}
      trackLength={trackLengthFor(containerHeight)}
    />
    <ZoomScrollbar
      pan={panX}
      zoom={zoom}
      axis='horizontal'
      contentLength={containerWidth}
      trackLength={trackLengthFor(containerWidth)}
    />
  </View>
)
