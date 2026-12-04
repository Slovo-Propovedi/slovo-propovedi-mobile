import { type Rect } from './samplingGeometry'
import { clampPanAxis, maxPanFor } from './samplingZoom'

interface ThumbGeometry {
  offset: number
  size: number
}

// Chunky on purpose: 12 pt is a comfortable thumb and a grabbable target
// without a cross-axis halo (RNGH hands a touch to the topmost detector, so a
// halo across the bar would swallow sampling; the halo runs along the track).
export const SCROLLBAR_THICKNESS = 12
// A hairline inset keeps the VERTICAL bar inside the screen; the horizontal bar
// spans the full width by construction. Its inner edge lines up with the island.
export const SCROLLBAR_SCREEN_INSET = 4
// Mirrors INDENTS.lowest: the gap that keeps bars clear of both glass islands.
export const SCROLLBAR_ISLAND_GAP = 4
// The thumb never shrinks below this, so the bar still reads as a drag control
// even at the full-coverage boundary.
export const SCROLLBAR_MIN_THUMB = 24

/**
 * Screen bounds of one scrollbar track under the overflow model: the
 * horizontal bar spans the full screen width a few points above the zoom
 * island, the vertical bar fills the band between the top-right sampling island
 * and the horizontal bar and is inset from the right screen edge.
 * @param params - Bar axis and the screen/island rects it must avoid.
 * @param params.axis - Vertical bar on the right or horizontal bar at the bottom.
 * @param params.islandRect - Screen bounds of the top-right sampling island.
 * @param params.viewportWidth - Screen width.
 * @param params.zoomIslandRect - Screen bounds of the bottom-centre zoom island.
 */
export const scrollbarTrackRect = ({
  axis,
  islandRect,
  viewportWidth,
  zoomIslandRect,
}: {
  axis: 'horizontal' | 'vertical'
  islandRect: Rect
  viewportWidth: number
  zoomIslandRect: Rect
}): Rect => {
  const horizontalTop = zoomIslandRect.top - SCROLLBAR_ISLAND_GAP - SCROLLBAR_THICKNESS

  if (axis === 'horizontal')
    return { height: SCROLLBAR_THICKNESS, left: 0, top: horizontalTop, width: viewportWidth }

  const top = islandRect.top + islandRect.height + SCROLLBAR_ISLAND_GAP

  return {
    height: Math.max(0, horizontalTop - top),
    left: Math.max(0, viewportWidth - SCROLLBAR_SCREEN_INSET - SCROLLBAR_THICKNESS),
    top,
    width: SCROLLBAR_THICKNESS,
  }
}

/**
 * Thumb position and length of a custom scrollbar for the zoomed image. The
 * thumb takes the visible share of the scaled content (`viewport / content ×
 * scale`) and slides across the remaining track as the pan offset moves the
 * viewport. A non-scrollable axis fills the whole track.
 * @param pan - Pan offset on the scrollbar's axis.
 * @param contentLength - Unscaled contain-frame length on the axis.
 * @param viewportLength - Screen length on the axis.
 * @param trackLength - Length of the scrollbar track.
 * @param scale - Current zoom scale (1 = no scrolling possible).
 */
export const scrollThumbGeometry = (
  pan: number,
  contentLength: number,
  viewportLength: number,
  trackLength: number,
  scale: number,
): ThumbGeometry => {
  'worklet'

  if (trackLength <= 0) return { offset: 0, size: 0 }

  const scaledContent = contentLength * scale
  if (scale <= 0 || contentLength <= 0 || scaledContent <= viewportLength)
    return { offset: 0, size: trackLength }

  const visibleShare = viewportLength / scaledContent
  const size = Math.min(trackLength, Math.max(SCROLLBAR_MIN_THUMB, trackLength * visibleShare))
  const limit = maxPanFor(contentLength, viewportLength, scale)
  const fraction = limit > 0 ? Math.min(1, Math.max(0, 0.5 - pan / (2 * limit))) : 0

  return { offset: fraction * (trackLength - size), size }
}

/**
 * New pan offset after dragging a scrollbar thumb: the thumb travels across
 * the track while the content moves under the viewport. Positive thumb travel
 * always scrolls the content, so the pan offset moves the other way and is
 * clamped to the scrollable range.
 * @param basePan - Pan offset captured when the drag started.
 * @param thumbDelta - Thumb travel along the track.
 * @param contentLength - Unscaled contain-frame length on the axis.
 * @param viewportLength - Screen length on the axis.
 * @param trackLength - Length of the scrollbar track.
 * @param scale - Current zoom scale.
 */
export const panForThumbDrag = (
  basePan: number,
  thumbDelta: number,
  contentLength: number,
  viewportLength: number,
  trackLength: number,
  scale: number,
): number => {
  'worklet'

  if (trackLength <= 0 || scale <= 1 || contentLength <= 0) return basePan

  const scaledContent = contentLength * scale
  if (scaledContent <= viewportLength) return basePan

  const { size } = scrollThumbGeometry(basePan, contentLength, viewportLength, trackLength, scale)
  const travel = trackLength - size
  if (travel <= 0) return basePan

  return clampPanAxis(
    basePan - (thumbDelta * (scaledContent - viewportLength)) / travel,
    contentLength,
    viewportLength,
    scale,
  )
}
