// Progress at which the fading compact row stops accepting touches: close
// enough to gone that it no longer intercepts taps.
export const PLAYLIST_TOP_POINTER_HIDE_PROGRESS = 0.9

const getProgress = (scrollY: number, compactRowHeight: number): number => {
  'worklet'
  if (compactRowHeight <= 0) return 0

  return Math.min(Math.max(scrollY / compactRowHeight, 0), 1)
}

/**
 * Pose of the inline queue's top block as a pure function of the list offset.
 *
 * Only the compact cover row hides: it fades while the header+list block slides
 * up by the row's measured height, handing the row's space to the header and
 * growing the list frame upward. The window is the row's own height, so the
 * slide stays in lockstep with the list movement — no threshold, no snap. Pure
 * and symmetric, so scrolling back to the top restores the row through the same
 * ramp.
 *
 * Reduced motion keeps the fade but drops the slide, so nothing moves while the
 * row dissolves in place.
 *
 * Worklet-safe: used directly by the animated styles.
 * @param scrollY - Live vertical list offset.
 * @param compactRowHeight - Measured compact row height; also the motion window.
 * @param reducedMotion - Whether the system asks for reduced motion.
 * @returns Compact row opacity and the translating block's upward transform.
 */
export const getPlaylistTopBlockMotion = (
  scrollY: number,
  compactRowHeight: number,
  reducedMotion = false,
): { compactOpacity: number; overlayTranslateY: number } => {
  'worklet'
  const progress = getProgress(scrollY, compactRowHeight)

  return {
    compactOpacity: 1 - progress,
    overlayTranslateY: reducedMotion ? 0 : -compactRowHeight * progress,
  }
}

/**
 * Whether the compact row is faded enough to stop accepting touches.
 * Worklet-safe: used by the hidden-state reaction.
 * @param scrollY - Live vertical list offset.
 * @param compactRowHeight - Measured compact row height; also the motion window.
 */
export const isPlaylistTopBlockHidden = (scrollY: number, compactRowHeight: number): boolean => {
  'worklet'
  return getProgress(scrollY, compactRowHeight) >= PLAYLIST_TOP_POINTER_HIDE_PROGRESS
}
