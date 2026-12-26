const TITLE_DECEL_START = 0.7
const TITLE_FAST_VELOCITY = 1.25
const TITLE_TAIL_CUBE_WEIGHT = 1 / 8

/**
 * Title motion curve over the full [0, 1] flight: constant fast speed for the
 * first 70%, then a C1-continuous quadratic-velocity tail that reaches zero
 * speed exactly at p = 1. The area integrates to 1 (fast start, smooth stop).
 * Worklet-safe.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 */
export const getExpandTitleEase = (progress: number): number => {
  'worklet'
  const p = Math.min(Math.max(progress, 0), 1)
  if (p <= TITLE_DECEL_START) return p * TITLE_FAST_VELOCITY

  const u = (p - TITLE_DECEL_START) / (1 - TITLE_DECEL_START)
  const inverse = 1 - u

  return 1 - inverse * inverse * inverse * TITLE_TAIL_CUBE_WEIGHT
}
