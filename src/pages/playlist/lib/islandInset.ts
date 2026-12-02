// Floating header subviews are laid out INSIDE the native header, which already
// applies its own leading/trailing padding (~16dp on both iOS and Android). The
// islands therefore cannot hard-code the full gutter: they measure the real gap
// and add only the difference. Layout heights are floats; a sub-pixel difference
// must not trigger another correction pass.
const MARGIN_EPSILON = 0.5

/**
 * Derives the island margin from the measured on-screen gap.
 *
 * The caller tries a margin, measures the gap from the screen edge to the
 * island's outer edge, and calls this with the current margin. The result is
 * the margin that makes the gap equal `targetGap`, never negative: when the
 * native header already gives the full gutter, the island adds nothing.
 * @param currentMargin - Margin currently applied by the island.
 * @param measuredGap - Measured screen-edge gap including the current margin.
 * @param targetGap - Desired final gap (the content gutter).
 */
export const getIslandMargin = (
  currentMargin: number,
  measuredGap: number,
  targetGap: number,
): number => {
  if (Math.abs(targetGap - measuredGap) < MARGIN_EPSILON) return currentMargin

  return Math.max(0, currentMargin + targetGap - measuredGap)
}
