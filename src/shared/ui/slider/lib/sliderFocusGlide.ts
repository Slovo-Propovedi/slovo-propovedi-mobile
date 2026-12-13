import { type GetColumnScrollTarget } from './sliderScroll.types'

const FOCUS_EPSILON_PX = 1

interface SliderFocusGlideContext {
  /** Cancels the debounced quiet snap before a real glide takes over. */
  cancelPendingSnap: () => void
  getColumnScrollTarget: GetColumnScrollTarget
  glideTo: (from: number, to: number) => void
  nodeRef: { readonly current: HTMLElement | null }
}

// Glides the row to the centre target of the column that just gained focus.
//
// A target already under the current offset is a no-op — no glide and no snap
// cancellation — so the leading columns never move the row until focus crosses
// the middle. Returns false when there is nothing to steer (no node yet, or a
// column outside the row).
export const glideToFocusColumn = (
  { cancelPendingSnap, getColumnScrollTarget, glideTo, nodeRef }: SliderFocusGlideContext,
  columnIndex: number,
): boolean => {
  const targetNode = nodeRef.current
  if (!targetNode) return false
  const target = getColumnScrollTarget(columnIndex)
  if (target === null) return false
  const current = targetNode.scrollLeft
  if (Math.abs(current - target) < FOCUS_EPSILON_PX) return true

  cancelPendingSnap()
  glideTo(current, target)

  return true
}
