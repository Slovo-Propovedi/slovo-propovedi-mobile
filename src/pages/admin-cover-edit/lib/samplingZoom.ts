import { type Rect, SAMPLING_BUTTON_SIZE } from './samplingGeometry'

export interface Point {
  x: number
  y: number
}
// One row of [−] label [+]: the label's fixed slot makes the capsule width
// known before the first layout pass.
export const ZOOM_LABEL_WIDTH = 48
export const ZOOM_ISLAND_WIDTH = SAMPLING_BUTTON_SIZE * 2 + ZOOM_LABEL_WIDTH
const ZOOM_ISLAND_HEIGHT = SAMPLING_BUTTON_SIZE
export const ZOOM_STEPS = [1, 1.5, 2, 2.5, 3, 4] as const

/**
 * Left edge that centres the zoom island on the overlay width.
 * @param screenWidth - Overlay width.
 */
export const zoomIslandLeft = (screenWidth: number): number =>
  Math.max(0, (screenWidth - ZOOM_ISLAND_WIDTH) / 2)

/**
 * Screen bounds of the bottom-centre zoom island. The scrollbars derive their
 * lower limit from it, so the island and the bar can never overlap.
 * @param screenWidth - Overlay width.
 * @param screenHeight - Overlay height.
 * @param bottom - Distance from the overlay's bottom edge.
 */
export const zoomIslandRect = (
  screenWidth: number,
  screenHeight: number,
  bottom: number,
): Rect => ({
  height: ZOOM_ISLAND_HEIGHT,
  left: zoomIslandLeft(screenWidth),
  top: screenHeight - bottom - ZOOM_ISLAND_HEIGHT,
  width: ZOOM_ISLAND_WIDTH,
})

/**
 * Next zoom step index, clamped to the available scales.
 * @param index - Current index in {@link ZOOM_STEPS}.
 * @param direction - -1 for «−», 1 for «+».
 */
export const stepZoomIndex = (index: number, direction: -1 | 1): number =>
  Math.min(ZOOM_STEPS.length - 1, Math.max(0, index + direction))

/**
 * Human label of a zoom scale: `1x`, `1.5x`, `2x`, …, `4x`.
 * @param scale - One of {@link ZOOM_STEPS}.
 */
export const formatZoom = (scale: number): string => `${scale}x`

/**
 * Largest pan offset that still keeps the scaled image covering the screen on
 * one axis: half of the scaled content's excess over the viewport (zero below).
 * @param contentLength - Unscaled contain-frame length on the axis.
 * @param viewportLength - Screen length on the axis.
 * @param scale - Current zoom scale.
 */
export const maxPanFor = (contentLength: number, viewportLength: number, scale: number): number => {
  'worklet'

  return Math.max(0, (contentLength * scale - viewportLength) / 2)
}

/**
 * Clamps one axis of the pan offset into the scrollable range.
 * @param value - Requested pan offset.
 * @param contentLength - Unscaled contain-frame length on the axis.
 * @param viewportLength - Screen length on the axis.
 * @param scale - Current zoom scale.
 */
export const clampPanAxis = (
  value: number,
  contentLength: number,
  viewportLength: number,
  scale: number,
): number => {
  'worklet'

  const limit = maxPanFor(contentLength, viewportLength, scale)

  return Math.min(limit, Math.max(-limit, value))
}

/**
 * Clamps both pan axes to keep the image covering the screen.
 * @param pan - Requested pan offset.
 * @param contentWidth - Unscaled contain-frame width.
 * @param contentHeight - Unscaled contain-frame height.
 * @param viewportWidth - Screen width.
 * @param viewportHeight - Screen height.
 * @param scale - Current zoom scale.
 */
export const clampPan = (
  pan: Point,
  contentWidth: number,
  contentHeight: number,
  viewportWidth: number,
  viewportHeight: number,
  scale: number,
): Point => {
  'worklet'

  return {
    x: clampPanAxis(pan.x, contentWidth, viewportWidth, scale),
    y: clampPanAxis(pan.y, contentHeight, viewportHeight, scale),
  }
}

/**
 * Maps a screen touch back to untransformed contain-frame coordinates: undo the
 * pan, then the scale around the frame centre. The result stays in screen
 * coordinates, so the caller maps it through the contain rect — valid even over
 * the old letterbox once the enlarged image covers it.
 * @param point - Touch position in screen coordinates.
 * @param center - Scale anchor (the contain-frame centre in screen coordinates).
 * @param scale - Current zoom scale (1 = no zoom).
 * @param pan - Current pan offset (zero when not scrolled).
 */
export const unzoomPoint = (point: Point, center: Point, scale: number, pan?: Point): Point => {
  'worklet'

  if (scale <= 0) return point

  return {
    x: center.x + (point.x - (pan ? pan.x : 0) - center.x) / scale,
    y: center.y + (point.y - (pan ? pan.y : 0) - center.y) / scale,
  }
}
