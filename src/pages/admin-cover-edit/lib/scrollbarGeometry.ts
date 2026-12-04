import { clampPanAxis, maxPanFor } from './samplingZoom'

interface ThumbGeometry {
  offset: number
  size: number
}

/**
 * Thumb position and length of a custom scrollbar for the zoomed frame. The
 * thumb takes `1 / scale` of the track (the visible share of the content) and
 * slides across the remaining track as the pan offset moves the viewport.
 * @param pan - Pan offset on the scrollbar's axis.
 * @param contentLength - Displayed frame length on the axis.
 * @param trackLength - Length of the scrollbar track.
 * @param scale - Current zoom scale (1 = no scrolling possible).
 */
export const scrollThumbGeometry = (
  pan: number,
  contentLength: number,
  trackLength: number,
  scale: number,
): ThumbGeometry => {
  'worklet'

  if (trackLength <= 0) return { offset: 0, size: 0 }
  if (scale <= 1 || contentLength <= 0) return { offset: 0, size: trackLength }

  const size = trackLength / scale
  const limit = maxPanFor(contentLength, scale)
  const fraction = limit > 0 ? Math.min(1, Math.max(0, 0.5 - pan / (2 * limit))) : 0

  return { offset: fraction * (trackLength - size), size }
}

/**
 * New pan offset after dragging a scrollbar thumb: the thumb moves over the
 * track at the mirrored speed of the content under the viewport. Positive
 * thumb travel always scrolls the content, so the pan offset moves the other
 * way and is clamped to the scrollable range.
 * @param basePan - Pan offset captured when the drag started.
 * @param thumbDelta - Thumb travel along the track.
 * @param contentLength - Displayed frame length on the axis.
 * @param trackLength - Length of the scrollbar track.
 * @param scale - Current zoom scale.
 */
export const panForThumbDrag = (
  basePan: number,
  thumbDelta: number,
  contentLength: number,
  trackLength: number,
  scale: number,
): number => {
  'worklet'

  if (trackLength <= 0 || scale <= 1) return basePan

  return clampPanAxis(
    basePan - (thumbDelta * contentLength * scale) / trackLength,
    contentLength,
    scale,
  )
}
