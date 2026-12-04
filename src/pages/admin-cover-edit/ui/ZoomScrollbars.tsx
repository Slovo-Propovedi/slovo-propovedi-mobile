import { StyleSheet, View } from 'react-native'
import { type SharedValue } from 'react-native-reanimated'
import { type Rect } from '../lib/samplingGeometry'
import { scrollbarTrackRect } from '../lib/scrollbarGeometry'
import { ZoomScrollbar } from './ZoomScrollbar'

/**
 * Custom scrollbars of the sampling overlay. The sampling pan owns the image
 * surface, so the zoomed image is scrolled from two draggable thumbs instead: a
 * vertical bar in the band between the two glass islands and a full-width
 * horizontal one just above the zoom island. An axis with nothing to scroll is
 * omitted; the caller hides both at 1×.
 * @param props - Content size, screen size, island rects and scroll state.
 * @param props.contentHeight - Unscaled contain-frame height.
 * @param props.contentWidth - Unscaled contain-frame width.
 * @param props.islandRect - Screen bounds of the top-right sampling island.
 * @param props.panX - Horizontal pan offset shared with the image.
 * @param props.panY - Vertical pan offset shared with the image.
 * @param props.viewportHeight - Screen height.
 * @param props.viewportWidth - Screen width.
 * @param props.zoom - Current zoom scale shared with the image.
 * @param props.zoomIslandRect - Screen bounds of the bottom zoom island.
 * @param props.zoomScale - Target scale of the current step, for bar visibility.
 */
export const ZoomScrollbars = ({
  contentHeight,
  contentWidth,
  islandRect,
  panX,
  panY,
  viewportHeight,
  viewportWidth,
  zoom,
  zoomIslandRect,
  zoomScale,
}: {
  contentHeight: number
  contentWidth: number
  islandRect: Rect
  panX: SharedValue<number>
  panY: SharedValue<number>
  viewportHeight: number
  viewportWidth: number
  zoom: SharedValue<number>
  zoomIslandRect: Rect
  zoomScale: number
}) => {
  const verticalTrack = scrollbarTrackRect({
    axis: 'vertical',
    islandRect,
    viewportWidth,
    zoomIslandRect,
  })
  const horizontalTrack = scrollbarTrackRect({
    axis: 'horizontal',
    islandRect,
    viewportWidth,
    zoomIslandRect,
  })
  const canScrollVertically = contentHeight * zoomScale > viewportHeight
  const canScrollHorizontally = contentWidth * zoomScale > viewportWidth

  return (
    <View pointerEvents='box-none' style={StyleSheet.absoluteFill}>
      {canScrollVertically ? (
        <ZoomScrollbar
          pan={panY}
          zoom={zoom}
          axis='vertical'
          track={verticalTrack}
          contentLength={contentHeight}
          viewportLength={viewportHeight}
        />
      ) : null}
      {canScrollHorizontally ? (
        <ZoomScrollbar
          pan={panX}
          zoom={zoom}
          axis='horizontal'
          track={horizontalTrack}
          contentLength={contentWidth}
          viewportLength={viewportWidth}
        />
      ) : null}
    </View>
  )
}
