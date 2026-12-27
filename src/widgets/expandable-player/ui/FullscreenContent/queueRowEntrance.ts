// Cold-open cascade: rows fade in one after another on the UI thread. The
// base delay keeps the morph enter pose visible before the first row starts;
// the row-index stagger is capped so rows mounted later while scrolling do not
// wait for a long invisible delay.
export const QUEUE_ROW_BASE_DELAY_MS = 160
export const QUEUE_ROW_STAGGER_MS = 40
export const QUEUE_ROW_FADE_MS = 220
export const QUEUE_ROW_MAX_STAGGERED_ROWS = 10

/**
 * Delay before the row's fade-in starts; purely derived from its index.
 * @param index - Row index in the continuation queue (0-based).
 */
export const getQueueRowEntranceDelay = (index: number): number => {
  'worklet'
  if (index <= 0) return QUEUE_ROW_BASE_DELAY_MS

  return (
    QUEUE_ROW_BASE_DELAY_MS +
    Math.min(Math.floor(index), QUEUE_ROW_MAX_STAGGERED_ROWS) * QUEUE_ROW_STAGGER_MS
  )
}
