import { QUEUE_PAGER_PAGE_SWITCH_THRESHOLD } from './queuePager'

const WHEEL_SCROLLED_THRESHOLD = 1

/**
 * Accumulates upward mouse-wheel deltas at the active page's scroll top and
 * reports when the accumulated pull crosses the page-switch threshold.
 * @param accumulated - Pull distance already accumulated, in dp.
 * @param deltaY - Wheel event vertical delta (negative = scroll up / pull down).
 * @param scrollY - Live offset of the active page's list.
 */
export const accumulateQueueWheelPull = (
  accumulated: number,
  deltaY: number,
  scrollY: number,
): { accumulated: number; switched: boolean } => {
  if (scrollY > WHEEL_SCROLLED_THRESHOLD || deltaY >= 0) return { accumulated: 0, switched: false }

  const next = accumulated + Math.abs(deltaY)
  if (next < QUEUE_PAGER_PAGE_SWITCH_THRESHOLD) return { accumulated: next, switched: false }

  return { accumulated: 0, switched: true }
}
