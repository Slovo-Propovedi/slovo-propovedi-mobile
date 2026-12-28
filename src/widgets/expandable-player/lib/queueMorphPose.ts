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
