import { clamp01, type ExpandStagePose, finalPose, interpolate } from './expandStages'

/** Start pose of the expanding artwork relative to its cover slot. */
export interface ExpandArtworkStart {
  scale: number
  translateX: number
  translateY: number
}

/** Progress at which the artwork reaches its fullscreen cover slot. */
export const EXPAND_ARTWORK_END = 0.6

/**
 * Moves and scales the cover from the mini slot into the fullscreen slot.
 * @param progress - Expand progress (0 = mini pill, 1 = fullscreen).
 * @param start - Mini-slot start pose relative to the cover slot.
 * @param reducedMotion - Whether the system asks for reduced motion.
 */
export const getExpandArtworkPose = (
  progress: number,
  start: ExpandArtworkStart,
  reducedMotion = false,
): ExpandStagePose => {
  'worklet'
  if (reducedMotion) return finalPose()
  const t = clamp01(progress / EXPAND_ARTWORK_END)

  return {
    opacity: 1,
    scale: interpolate(start.scale, 1, t),
    translateX: interpolate(start.translateX, 0, t),
    translateY: interpolate(start.translateY, 0, t),
  }
}

/**
 * Transform list of the artwork expand pose.
 * @param progress - Expand progress (0 = mini pill, 1 = fullscreen).
 * @param start - Mini-slot start pose relative to the cover slot.
 * @param reducedMotion - Whether the system asks for reduced motion.
 */
export const getExpandArtworkTransform = (
  progress: number,
  start: ExpandArtworkStart,
  reducedMotion = false,
) => {
  'worklet'
  const pose = getExpandArtworkPose(progress, start, reducedMotion)

  return [{ translateX: pose.translateX }, { translateY: pose.translateY }, { scale: pose.scale }]
}
