/**
 * Alpha of one inline-queue row as it approaches the pinned playlist header.
 *
 * The pinned band is transparent, so nothing may show through it: a row is fully
 * opaque when its top sits a full fade zone below the band's bottom edge,
 * dissolves linearly to zero at that edge, and stays invisible above it. Only
 * opacity is animated — the native list owns every position, so rows never get
 * a scroll-driven transform (the flicker cure).
 *
 * Worklet-safe: called directly by the rows' animated styles.
 * @param rowTop - Content-relative top offset of the row.
 * @param scrollY - Live vertical list offset.
 * @param bandBottom - Distance from the list frame top to the pinned band's bottom.
 * @param fadeHeight - Height of the fade band under the pinned header.
 * @returns Row opacity in [0, 1].
 */
export const getTopEdgeRowOpacity = (
  rowTop: number,
  scrollY: number,
  bandBottom: number,
  fadeHeight: number,
): number => {
  'worklet'
  if (fadeHeight <= 0) return 1

  const topInViewport = rowTop - scrollY

  return Math.min(Math.max((topInViewport - bandBottom) / fadeHeight, 0), 1)
}
