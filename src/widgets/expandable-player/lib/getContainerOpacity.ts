// The fullscreen sheet is binary: fully opaque for the whole expand/collapse
// gesture and invisible only at the exact collapsed rest. The pill underneath
// is always opaque, so it is covered until the sheet hides and shows the instant
// it does — no frame has both layers semi-transparent, and the expand never
// starts with a see-through rectangle.
/**
 * Opacity of the fullscreen container sheet at an expand/collapse progress.
 * On expand the mini layer is unmounted: nothing is painted underneath, so the
 * sheet is solid on every frame, the tap/flick flip frame included. On collapse
 * the pill is mounted underneath but stays covered: the sheet stays solid for
 * the whole gesture and hides only at the exact collapsed rest.
 * Worklet-safe: used directly by the container's animated style.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param isMiniLayerMounted - Whether the pill is mounted under the sheet (collapse, not expand).
 */
export const getContainerOpacity = (progress: number, isMiniLayerMounted: boolean): number => {
  'worklet'
  if (!isMiniLayerMounted) return 1

  return progress > 0 ? 1 : 0
}

/**
 * Opacity of the mini pill while it is mounted underneath the collapsing sheet.
 * The sheet is opaque for the whole gesture, so the pill needs no fade of its
 * own: it waits at full opacity and is revealed the instant the sheet hides at
 * the collapsed rest.
 * @param _progress - Expand/collapse progress; the pill stays opaque at every value.
 */
export const getMiniPlayerOpacity = (_progress: number): number => {
  'worklet'

  return 1
}
