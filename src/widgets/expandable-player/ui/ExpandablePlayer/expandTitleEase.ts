const TITLE_DECEL_START = 0.7
const TITLE_FAST_VELOCITY = 1.25
const TITLE_TAIL_CUBE_WEIGHT = 1 / 8

/** Progress at which the title's scale growth starts (last ~10% of the flight). */
export const TITLE_SCALE_START = 0.9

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

/**
 * Closed-form inverse of {@link getExpandTitleEase}: maps an eased title
 * position back to its flight progress. Worklet-safe.
 * @param eased - Title ease value in [0, 1].
 */
export const invertExpandTitleEase = (eased: number): number => {
  'worklet'
  if (eased <= 0) return 0
  if (eased >= 1) return 1
  if (eased <= TITLE_DECEL_START * TITLE_FAST_VELOCITY) return eased / TITLE_FAST_VELOCITY

  const inverse = Math.cbrt(8 * (1 - eased))
  const u = 1 - inverse

  return TITLE_DECEL_START + (1 - TITLE_DECEL_START) * u
}

/**
 * Title scale ramp: 0 through the body of the flight, then a quadratic
 * ease-in over the last 10% to 1, matching the cover's final growth curve.
 * Derivative is zero at the window start (no kink against the flat rest).
 * Worklet-safe.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 */
export const getExpandTitleScaleEase = (progress: number): number => {
  'worklet'
  if (progress <= TITLE_SCALE_START) return 0
  if (progress >= 1) return 1

  const u = (progress - TITLE_SCALE_START) / (1 - TITLE_SCALE_START)

  return u * u
}
