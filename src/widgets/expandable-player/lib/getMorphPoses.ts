/** Square slot in the middle-area coordinate space (top-left corner plus side). */
export interface MorphRect {
  left: number
  size: number
  top: number
}

/** Opacity plus a vertical offset for one choreographed layer. */
interface MorphPose {
  opacity: number
  translateY: number
}

// The artwork reaches the compact slot here; the queue enters right after.
export const MORPH_ARTWORK_END = 0.7
// The departing bottom track row only starts fading once the artwork is close.
const TRACK_INFO_FADE_START = 0.55
const TRACK_INFO_FADE_END = 0.7
// Shared downward offset the playlist header, the list and the compact texts
// enter from, so all three land on the same beat (user requirement).
export const LIST_ENTER_OFFSET = 24

const clamp01 = (value: number): number => {
  'worklet'
  return Math.min(Math.max(value, 0), 1)
}

const interpolate = (from: number, to: number, progress: number): number => {
  'worklet'
  return from + (to - from) * progress
}

/**
 * Geometry of the single shared artwork square over the morph.
 * Worklet-safe: used directly by the morph layer's animated style.
 * @param from - Cover slot rect in middle-area coordinates.
 * @param to - Compact queue slot rect in middle-area coordinates.
 * @param progress - Morph progress (0 = cover, 1 = list).
 */
export const getMorphArtworkGeometry = (
  from: MorphRect,
  to: MorphRect,
  progress: number,
): MorphRect => {
  'worklet'
  const t = clamp01(progress / MORPH_ARTWORK_END)

  return {
    left: interpolate(from.left, to.left, t),
    size: interpolate(from.size, to.size, t),
    top: interpolate(from.top, to.top, t),
  }
}

/**
 * Style frame of the shared artwork layer for one morph state: the square
 * frame interpolated between the slots, shifted by the panel clip and by the
 * frozen list offset (zero at the cover rest, full offset at the queue rest).
 * Worklet-safe: the animated style calls it on the UI thread with the live
 * progress; the render commits the resting frame (fallback slots and the
 * committed anchor progress) as the static style so a native relayout while
 * the flight runs cannot drop the square geometry (same contract as the
 * container's resting geometry) without reading a shared value during render.
 * @param from - Cover slot rect in middle-area coordinates.
 * @param to - Compact queue slot rect in middle-area coordinates.
 * @param progress - Morph progress (0 = cover, 1 = list).
 * @param clipTop - Panel clip edge in middle-area coordinates.
 * @param listOffset - Frozen list offset contribution, in dp.
 */
export const getMorphArtworkFrame = (
  from: MorphRect,
  to: MorphRect,
  progress: number,
  clipTop: number,
  listOffset: number,
): { height: number; left: number; top: number; width: number } => {
  'worklet'
  const geometry = getMorphArtworkGeometry(from, to, progress)

  return {
    height: geometry.size,
    left: geometry.left,
    top: geometry.top - clipTop - listOffset,
    width: geometry.size,
  }
}

/**
 * Exit pose of the cover's bottom track row: it rides the artwork's vertical
 * travel during W1, then fades out across W2. Worklet-safe.
 * @param progress - Morph progress.
 * @param travelY - Vertical distance between the cover and compact artwork slots.
 * @param reducedMotion - Whether the system asks for reduced motion.
 */
export const getTrackInfoExitPose = (
  progress: number,
  travelY: number,
  reducedMotion = false,
): MorphPose => {
  'worklet'
  const travelProgress = clamp01(progress / MORPH_ARTWORK_END)
  const fade = clamp01(
    (progress - TRACK_INFO_FADE_START) / (TRACK_INFO_FADE_END - TRACK_INFO_FADE_START),
  )

  if (reducedMotion) return { opacity: 1 - fade, translateY: 0 }

  const travel = -travelY * travelProgress

  // Normalize `-0` (progress 0) to a plain `0` so tests and style diffs match.
  return { opacity: 1 - fade, translateY: travel === 0 ? 0 : travel }
}

/**
 * Enter pose of the queue: header, list and compact-row texts share ONE offset
 * so they slide up together from below their final positions. Worklet-safe.
 * @param progress - Morph progress.
 * @param reducedMotion - Whether the system asks for reduced motion.
 */
export const getListEnterPose = (progress: number, reducedMotion = false): MorphPose => {
  'worklet'
  const enter = clamp01((progress - MORPH_ARTWORK_END) / (1 - MORPH_ARTWORK_END))

  return {
    opacity: enter,
    translateY: reducedMotion ? 0 : LIST_ENTER_OFFSET * (1 - enter),
  }
}
