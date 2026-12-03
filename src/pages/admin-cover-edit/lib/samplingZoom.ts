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
 * Maps a touch in the transformed image container back to untransformed
 * container coordinates. The displayed image is scaled from its centre, so the
 * sampling pixel must be read at the inverse distance from that centre.
 * @param point - Touch position in the scaled container.
 * @param center - Scale anchor (the image container centre).
 * @param scale - Current zoom scale (1 = no zoom).
 */
export const unzoomPoint = (point: Point, center: Point, scale: number): Point => {
  'worklet'

  if (scale <= 0) return point

  return {
    x: center.x + (point.x - center.x) / scale,
    y: center.y + (point.y - center.y) / scale,
  }
}
