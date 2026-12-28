/** Opacity plus a vertical offset for one choreographed layer. */
interface MorphPose {
  opacity: number
  translateY: number
}

// The artwork reaches the compact slot here; the queue enters in parallel.
export const MORPH_ARTWORK_END = 0.7
// The queue content starts sliding/fading in while the persistent layers are
// still flying, so the morph reads as motion end-to-end instead of popping in
// only after the artwork lands.
export const LIST_ENTER_START = 0.4
// Shared downward offset the playlist header, the list and the compact texts
// enter from, so all three land on the same beat (user requirement).
export const LIST_ENTER_OFFSET = 24

const clamp01 = (value: number): number => {
  'worklet'
  return Math.min(Math.max(value, 0), 1)
}

/**
 * Enter pose of the queue: header, list and compact-row texts share ONE offset
 * so they slide up together from below their final positions. Worklet-safe.
 * @param progress - Morph progress.
 * @param reducedMotion - Whether the system asks for reduced motion.
 */
export const getListEnterPose = (progress: number, reducedMotion = false): MorphPose => {
  'worklet'
  const enter = clamp01((progress - LIST_ENTER_START) / (1 - LIST_ENTER_START))

  return {
    opacity: enter,
    translateY: reducedMotion ? 0 : LIST_ENTER_OFFSET * (1 - enter),
  }
}
