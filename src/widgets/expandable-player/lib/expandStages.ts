import { RADIUSES } from 'shared/ui/theme'

// Pose windows of the mini → fullscreen expand over its single progress
// (0 = mini pill, 1 = fullscreen); they run in reverse on close.

/** Progress at which the remaining controls make their quick opacity reveal. */
export const EXPAND_SECONDARY_START = 0.85
/** End of the early fade of the pill's remaining content during expand. */
export const EXPAND_PILL_CONTENT_FADE_END = 0.15

/** Artwork pose adds the cover corner radius (layer dp) driven with the scale. */
export interface ExpandArtworkPose extends ExpandStagePose {
  radius: number
}

/** Opacity, scale and offset of one staged expand element. */
interface ExpandStagePose {
  opacity: number
  scale: number
  translateX: number
  translateY: number
}

export const clamp01 = (value: number): number => {
  'worklet'
  return Math.min(Math.max(value, 0), 1)
}

/**
 * Whether the player is anywhere inside the expand/collapse flight: any
 * non-zero progress, including the very first expand frame. The collapsed pill
 * rest is exactly progress 0. Flight-owned colour and overflow gates read this
 * so they flip at flight start and return to the pill state only at the rest.
 * Worklet-safe.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 */
export const isFlightActive = (progress: number): boolean => {
  'worklet'
  return progress > 0
}

export const interpolate = (from: number, to: number, progress: number): number => {
  'worklet'
  return from + (to - from) * progress
}

export const ramp = (progress: number, start: number, end: number): number => {
  'worklet'
  return clamp01((progress - start) / (end - start))
}

const finalPose = (): ExpandStagePose => {
  'worklet'
  return { opacity: 1, scale: 1, translateX: 0, translateY: 0 }
}

export const finalArtworkPose = (): ExpandArtworkPose => {
  'worklet'
  return { ...finalPose(), radius: RADIUSES.slider }
}

/**
 * Quick opacity reveal of the remaining controls.
 * @param progress - Expand progress (0 = mini pill, 1 = fullscreen).
 * @param reducedMotion - Whether the system asks for reduced motion.
 */
export const getExpandSecondaryOpacity = (progress: number, reducedMotion = false): number => {
  'worklet'
  if (reducedMotion) return 1

  return ramp(progress, EXPAND_SECONDARY_START, 1)
}

/**
 * Opacity of the mini pill's remaining (non-persistent) content while the
 * sheet grows: the persistent cover, title and transport fly on their own
 * layers; only the placeholders/expand chevron/download strip fade over the
 * first slice of the flight instead of vanishing on the first drag frame.
 * Reverses on collapse.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param reducedMotion - Whether the system asks for reduced motion.
 */
export const getExpandPillContentOpacity = (progress: number, reducedMotion = false): number => {
  'worklet'
  if (reducedMotion) return progress > 0 ? 0 : 1

  return 1 - ramp(progress, 0, EXPAND_PILL_CONTENT_FADE_END)
}
