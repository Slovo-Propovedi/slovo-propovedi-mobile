import { MORPH_ARTWORK_END } from './getMorphPoses'

const clamp01 = (value: number): number => {
  'worklet'
  return Math.min(Math.max(value, 0), 1)
}

/**
 * Normalized flight progress over the artwork's window `[0, MORPH_ARTWORK_END]`,
 * so titles, buttons and the cover share one arrival beat. Worklet-safe.
 * @param queueProgress - Queue morph progress (0 = cover, 1 = list).
 */
export const getQueueMorphWindowProgress = (queueProgress: number): number => {
  'worklet'
  return clamp01(queueProgress / MORPH_ARTWORK_END)
}

/**
 * Queue-flight weight: the artwork-window progress attenuated by the expand
 * progress. At fullscreen rest it is the raw window progress; once a player
 * collapse overlaps a queue-close flight it fades to zero at the pill, so the
 * expand pose always wins at p = 0 instead of leaving a stale queue pose.
 * Worklet-safe.
 * @param queueProgress - Queue morph progress (0 = cover, 1 = list).
 * @param expandProgress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 */
export const getQueueMorphWeight = (queueProgress: number, expandProgress: number): number => {
  'worklet'
  return getQueueMorphWindowProgress(queueProgress) * clamp01(expandProgress)
}

/**
 * Vertical local offset of the queue's persistent layers: the queue page's
 * pager-column travel (history pull moves the queue page down by one page
 * height) minus the list scroll, both following the queue progress and fading
 * out with the expand progress so a collapse lands cleanly on the pill.
 * Worklet-safe.
 * @param scrollY - Live queue list offset.
 * @param pagerProgress - Queue pager progress (0 = queue page, 1 = history page).
 * @param pagerPageHeight - Measured pager page height in dp.
 * @param queueProgress - Queue morph progress (0 = cover, 1 = list).
 * @param expandProgress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 */
export const getQueueLayerOffsetY = (
  scrollY: number,
  pagerProgress: number,
  pagerPageHeight: number,
  queueProgress: number,
  expandProgress: number,
): number => {
  'worklet'
  const pagerOffset = clamp01(pagerProgress) * Math.max(pagerPageHeight, 0)
  const q = clamp01(queueProgress)
  const p = clamp01(expandProgress)

  return (pagerOffset - scrollY) * q * p
}
