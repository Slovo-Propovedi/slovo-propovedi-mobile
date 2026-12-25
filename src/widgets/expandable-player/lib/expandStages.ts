import { RADIUSES } from 'shared/ui/theme'

// Pose windows of the mini → fullscreen expand over its single progress
// (0 = mini pill, 1 = fullscreen); they run in reverse on close.

/** Title reveal window. */
export const EXPAND_TITLE_START = 0.3
export const EXPAND_TITLE_END = 0.7
/** Transport reveal window, overlapping the titles. */
export const EXPAND_TRANSPORT_START = 0.5
export const EXPAND_TRANSPORT_END = 0.85
/** Progress at which the remaining controls make their quick opacity reveal. */
export const EXPAND_SECONDARY_START = 0.85
/** End of the early fade of the pill's own title/transport during expand. */
export const EXPAND_PILL_CONTENT_FADE_END = 0.15

const TITLE_START_SCALE = 0.85
const TITLE_START_OFFSET = 20
const TRANSPORT_START_SCALE = 0.7
const TRANSPORT_START_OFFSET = 28

/** Artwork pose adds the cover corner radius (layer dp) driven with the scale. */
export interface ExpandArtworkPose extends ExpandStagePose {
  radius: number
}

/** Opacity, scale and offset of one staged expand element. */
export interface ExpandStagePose {
  opacity: number
  scale: number
  translateX: number
  translateY: number
}

export const clamp01 = (value: number): number => {
  'worklet'
  return Math.min(Math.max(value, 0), 1)
}

export const interpolate = (from: number, to: number, progress: number): number => {
  'worklet'
  return from + (to - from) * progress
}

const ramp = (progress: number, start: number, end: number): number => {
  'worklet'
  return clamp01((progress - start) / (end - start))
}

export const finalPose = (): ExpandStagePose => {
  'worklet'
  return { opacity: 1, scale: 1, translateX: 0, translateY: 0 }
}

export const finalArtworkPose = (): ExpandArtworkPose => {
  'worklet'
  return { ...finalPose(), radius: RADIUSES.slider }
}

/**
 * Fades, scales and lifts the title block into place.
 * @param progress - Expand progress (0 = mini pill, 1 = fullscreen).
 * @param reducedMotion - Whether the system asks for reduced motion.
 */
export const getExpandTitlePose = (progress: number, reducedMotion = false): ExpandStagePose => {
  'worklet'
  if (reducedMotion) return finalPose()
  const t = ramp(progress, EXPAND_TITLE_START, EXPAND_TITLE_END)

  return {
    opacity: t,
    scale: interpolate(TITLE_START_SCALE, 1, t),
    translateX: 0,
    translateY: interpolate(TITLE_START_OFFSET, 0, t),
  }
}

/**
 * Fades, scales and shifts the transport row into place.
 * @param progress - Expand progress (0 = mini pill, 1 = fullscreen).
 * @param reducedMotion - Whether the system asks for reduced motion.
 */
export const getExpandTransportPose = (
  progress: number,
  reducedMotion = false,
): ExpandStagePose => {
  'worklet'
  if (reducedMotion) return finalPose()
  const t = ramp(progress, EXPAND_TRANSPORT_START, EXPAND_TRANSPORT_END)

  return {
    opacity: t,
    scale: interpolate(TRANSPORT_START_SCALE, 1, t),
    translateX: 0,
    translateY: interpolate(TRANSPORT_START_OFFSET, 0, t),
  }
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
 * Opacity of the mini pill's own title/transport content while the sheet grows:
 * fades out smoothly over the first slice of the flight instead of vanishing on
 * the first drag frame; reverses on collapse.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param reducedMotion - Whether the system asks for reduced motion.
 */
export const getExpandPillContentOpacity = (progress: number, reducedMotion = false): number => {
  'worklet'
  if (reducedMotion) return progress > 0 ? 0 : 1

  return 1 - ramp(progress, 0, EXPAND_PILL_CONTENT_FADE_END)
}
