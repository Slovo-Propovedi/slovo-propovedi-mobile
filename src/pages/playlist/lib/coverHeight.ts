// Cover height tracks the visible content area but never outgrows the ceiling:
// on large screens the cap keeps the hero proportional, on small ones the cover
// shrinks with the viewport.
const MAX_IMAGE_HEIGHT = 600
// Cover height is 65% of the visible content area.
const BASE_IMAGE_HEIGHT_RATIO = 0.65

const finiteNonNegative = (value: number): number =>
  Number.isFinite(value) && value > 0 ? value : 0

/**
 * Height of the playlist hero cover for a viewport and its safe-area bars.
 * Parses the measured inputs at the boundary: a non-finite viewport or inset
 * collapses to a finite non-negative height instead of propagating NaN into the
 * hero layout (`Math.max(NaN, 0)` would otherwise stay NaN).
 * @param viewportHeight - Viewport height in dp.
 * @param safeTop - Top safe-area inset in dp.
 * @param safeBottom - Bottom safe-area inset in dp.
 * @returns Hero cover height in dp, in [0, 600].
 */
export const getCoverHeight = (
  viewportHeight: number,
  safeTop: number,
  safeBottom: number,
): number => {
  const visibleHeight = Math.max(
    finiteNonNegative(viewportHeight) - finiteNonNegative(safeTop) - finiteNonNegative(safeBottom),
    0,
  )

  return Math.min(visibleHeight * BASE_IMAGE_HEIGHT_RATIO, MAX_IMAGE_HEIGHT)
}
