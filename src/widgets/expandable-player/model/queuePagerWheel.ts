import { isQueuePagerAtTop, QUEUE_PAGER_PAGE_SWITCH_THRESHOLD } from './queuePager'

// Wheel `deltaMode` values mapped to a pixel-scale pull distance in dp:
// DOM_DELTA_PIXEL (0) is already pixels, DOM_DELTA_LINE (1) is ~40 px per
// line (Firefox), DOM_DELTA_PAGE (2) is ~800 px per page.
const PIXEL_DELTA_SCALE = 1
const LINE_DELTA_SCALE = 40
const PAGE_DELTA_SCALE = 800
// Most pull a single wheel event may contribute: half the switch threshold, so
// one notch (Chrome ~100 px, Firefox 3 lines) or a scroll burst can never
// switch the page alone, while two consistent notches cross the threshold.
const WHEEL_EVENT_PULL_CAP = QUEUE_PAGER_PAGE_SWITCH_THRESHOLD / 2

const wheelPullScale = (deltaMode: number): number => {
  if (deltaMode === 1) return LINE_DELTA_SCALE
  if (deltaMode === 2) return PAGE_DELTA_SCALE
  return PIXEL_DELTA_SCALE
}

/**
 * Accumulates wheel travel toward the other pager page at the active page's
 * anchor and reports when it crosses the page-switch threshold: at the queue
 * top a wheel-up (negative deltaY) brings history in from above; at the
 * inverted history bottom anchor a wheel-up returns to the queue. Wheel-down
 * (positive deltaY) scrolls the queue list / toward older history entries and
 * is never captured. Deltas are normalized by `deltaMode` (pixels, lines or
 * pages) and capped per event at half the threshold.
 * @param accumulated - Pull distance already accumulated, in dp.
 * @param deltaY - Wheel event vertical delta (negative = wheel up).
 * @param scrollY - Live offset of the active page's list.
 * @param deltaMode - Wheel event delta unit (0 pixels, 1 lines, 2 pages).
 */
export const accumulateQueueWheelPull = (
  accumulated: number,
  deltaY: number,
  scrollY: number,
  deltaMode = 0,
): { accumulated: number; switched: boolean } => {
  if (!isQueuePagerAtTop(scrollY) || deltaY >= 0) return { accumulated: 0, switched: false }

  const pull = Math.min(Math.abs(deltaY) * wheelPullScale(deltaMode), WHEEL_EVENT_PULL_CAP)
  const next = accumulated + pull
  if (next < QUEUE_PAGER_PAGE_SWITCH_THRESHOLD) return { accumulated: next, switched: false }

  return { accumulated: 0, switched: true }
}
