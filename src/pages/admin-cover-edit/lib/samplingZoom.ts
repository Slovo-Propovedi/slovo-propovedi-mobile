import { SAMPLING_BUTTON_SIZE } from './samplingGeometry'

interface Point {
  x: number
  y: number
}

// The zoom island is one row of [−] label [+]: the label gets its own fixed slot
// so the capsule width is known before the first layout pass.
export const ZOOM_LABEL_WIDTH = 48
export const ZOOM_ISLAND_WIDTH = SAMPLING_BUTTON_SIZE * 2 + ZOOM_LABEL_WIDTH
export const ZOOM_STEPS = [1, 1.5, 2, 2.5, 3, 4] as const

/**
 * Left edge that centres the zoom island on the overlay width.
 * @param screenWidth - Overlay width.
 */
export const zoomIslandLeft = (screenWidth: number): number =>
  Math.max(0, (screenWidth - ZOOM_ISLAND_WIDTH) / 2)

/**
 * Next zoom step index, clamped to the available scales. The buttons use it to
 * step through {@link ZOOM_STEPS} and to derive their disabled states.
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
 * Largest pan offset that still keeps the scaled image covering its container
 * on one axis. The image scales from its centre, so half of the overflow is
 * reachable in each direction.
 * @param contentLength - Container length on the axis.
 * @param scale - Current zoom scale.
 */
export const maxPanFor = (contentLength: number, scale: number): number => {
  'worklet'

  return Math.max(0, (contentLength * (scale - 1)) / 2)
}

/**
 * Clamps one axis of the pan offset into the scrollable range.
 * @param value - Requested pan offset.
 * @param contentLength - Container length on the axis.
 * @param scale - Current zoom scale.
 */
export const clampPanAxis = (value: number, contentLength: number, scale: number): number => {
  'worklet'

  const limit = maxPanFor(contentLength, scale)

  return Math.min(limit, Math.max(-limit, value))
}

/**
 * Clamps both pan axes so the visible frame never shows blank space.
 * @param pan - Requested pan offset.
 * @param width - Displayed frame width.
 * @param height - Displayed frame height.
 * @param scale - Current zoom scale.
 */
export const clampPan = (pan: Point, width: number, height: number, scale: number): Point => {
  'worklet'

  return {
    x: clampPanAxis(pan.x, width, scale),
    y: clampPanAxis(pan.y, height, scale),
  }
}

/**
 * Maps a touch in the transformed image container back to untransformed
 * container coordinates. The displayed image is scaled from its centre and
 * panned by the scrollbars, so the sampling pixel must be read at the inverse
 * distance from that centre after undoing the pan.
 * @param point - Touch position in the scaled container.
 * @param center - Scale anchor (the image container centre).
 * @param scale - Current zoom scale (1 = no zoom).
 * @param pan - Current pan offset (zero when not scrolled).
 */
export const unzoomPoint = (point: Point, center: Point, scale: number, pan?: Point): Point => {
  'worklet'

  if (scale <= 0) return point

  const offsetX = pan ? pan.x : 0
  const offsetY = pan ? pan.y : 0

  return {
    x: center.x + (point.x - offsetX - center.x) / scale,
    y: center.y + (point.y - offsetY - center.y) / scale,
  }
}
