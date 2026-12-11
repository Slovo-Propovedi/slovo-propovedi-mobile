/**
 * Alpha fade of one inline-queue row toward the bottom edge of the list frame.
 *
 * Rows are content-relative: a row at `rowOffset` sits at `rowOffset - scrollY`
 * in viewport coordinates, so its bottom is `rowOffset - scrollY + stride`. The
 * fade zone is the band of `fadeZone` px just above the list's bottom edge: a
 * row whose bottom is at or above the zone top stays opaque, and from there to
 * the edge it dissolves linearly to zero. Position-based, so the ramp mirrors
 * itself when scrolling back and needs no timing state.
 *
 * Worklet-safe: called directly by the rows' animated styles.
 * @param rowOffset - Content-relative top offset of the row.
 * @param scrollY - Live vertical list offset.
 * @param viewportHeight - Measured height of the visible list frame.
 * @param fadeZone - Height of the fade band above the frame's bottom edge.
 * @param stride - Row height (the distance between consecutive row tops).
 * @returns Row opacity in [0, 1].
 */
export const getListRowFade = (
  rowOffset: number,
  scrollY: number,
  viewportHeight: number,
  fadeZone: number,
  stride: number,
): number => {
  'worklet'
  if (viewportHeight <= 0 || fadeZone <= 0) return 1

  const rowBottom = rowOffset - scrollY + stride
  const zoneProgress = (viewportHeight - rowBottom) / fadeZone

  return Math.min(Math.max(zoneProgress, 0), 1)
}
