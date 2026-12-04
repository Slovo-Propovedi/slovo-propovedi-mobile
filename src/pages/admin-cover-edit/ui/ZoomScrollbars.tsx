import { StyleSheet, View } from 'react-native'
import { type SharedValue } from 'react-native-reanimated'
import { previewScrollbarTrackRect } from '../lib/previewScrollbarTrack'
import { type Rect } from '../lib/samplingGeometry'
import { scrollbarTrackRect } from '../lib/scrollbarGeometry'
import { ZoomScrollbar } from './ZoomScrollbar'

/**
 * Custom scrollbars of the sampling overlay. The sampling pan owns the image
 * surface, so the zoomed image is scrolled from two draggable thumbs instead: a
 * vertical bar in the band between the two glass islands and a full-width
 * horizontal one just above the zoom island. An axis with nothing to scroll is
 * omitted; the caller hides the whole overlay at 1×. Without island rects the
 * same bars serve the fullscreen viewer, spanning the safe-area-edges screen.
 * @param props - Content size, screen size, island rects and scroll state.
 * @param props.bottomInset - Bottom safe-area inset; used by the viewer layout.
 * @param props.contentHeight - Unscaled contain-frame height.
 * @param props.contentWidth - Unscaled contain-frame width.
 * @param props.islandRect - Top-right sampling island; omit for the viewer layout.
 * @param props.panX - Horizontal pan offset shared with the image.
 * @param props.panY - Vertical pan offset shared with the image.
 * @param props.topInset - Top safe-area inset; used by the viewer layout.
 * @param props.viewportHeight - Screen height.
 * @param props.viewportWidth - Screen width.
 * @param props.zoom - Current zoom scale shared with the image.
 * @param props.zoomIslandRect - Bottom zoom island; omit for the viewer layout.
 * @param props.zoomScale - Target scale of the current step, for bar visibility.
 */
export const ZoomScrollbars = ({
  bottomInset = 0,
  contentHeight,
  contentWidth,
  islandRect,
  panX,
  panY,
  topInset = 0,
  viewportHeight,
  viewportWidth,
  zoom,
  zoomIslandRect,
  zoomScale,
}: {
  /** Bottom safe-area inset; used by the viewer layout without islands. */
  bottomInset?: number
  contentHeight: number
  contentWidth: number
  /** Sampling island bounds; omit for the fullscreen viewer track layout. */
  islandRect?: Rect
  panX: SharedValue<number>
  panY: SharedValue<number>
  /** Top safe-area inset; used by the viewer layout without islands. */
  topInset?: number
  viewportHeight: number
  viewportWidth: number
  zoom: SharedValue<number>
  /** Zoom island bounds; omit for the fullscreen viewer track layout. */
  zoomIslandRect?: Rect
  zoomScale: number
}) => {
  const hasIslands = islandRect !== undefined && zoomIslandRect !== undefined
  const verticalTrack = hasIslands
    ? scrollbarTrackRect({ axis: 'vertical', islandRect, viewportWidth, zoomIslandRect })
    : previewScrollbarTrackRect({
        axis: 'vertical',
        bottomInset,
        topInset,
        viewportHeight,
        viewportWidth,
      })
  const horizontalTrack = hasIslands
    ? scrollbarTrackRect({ axis: 'horizontal', islandRect, viewportWidth, zoomIslandRect })
    : previewScrollbarTrackRect({
        axis: 'horizontal',
        bottomInset,
        topInset,
        viewportHeight,
        viewportWidth,
      })
  const canScrollVertically = contentHeight * zoomScale > viewportHeight
  const canScrollHorizontally = contentWidth * zoomScale > viewportWidth

  // At 1× (or when the contain frame still fits) there is nothing to scroll:
  // keep the whole overlay out of the tree instead of an empty touch surface.
  if (!canScrollVertically && !canScrollHorizontally) return null

  return (
    <View testID='zoom-scrollbars' pointerEvents='box-none' style={StyleSheet.absoluteFill}>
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
