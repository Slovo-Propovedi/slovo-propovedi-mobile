// Progress at which the compact row stops accepting touches: close enough to
// scrolled away that it no longer intercepts taps.
export const PLAYLIST_TOP_POINTER_HIDE_PROGRESS = 0.9

const getProgress = (scrollY: number, compactRowHeight: number): number => {
  'worklet'
  if (compactRowHeight <= 0) return 0

  return Math.min(Math.max(scrollY / compactRowHeight, 0), 1)
}

/**
 * Pose of the inline queue's top block as a pure function of the list offset.
 *
 * The compact cover row rides the scroll 1:1: it slides up by exactly the list
 * offset until its own height, so it physically disappears under the panel clip
 * instead of fading. The header+list block takes the same offset — its top stays
 * glued to the row's bottom, then it stays parked one row height up, so the
 * playlist header pins at the panel edge for deeper scrolls. No opacity is
 * involved anywhere; scrolling back to the top restores everything through the
 * same clamp.
 *
 * Worklet-safe: used directly by the animated styles.
 * @param scrollY - Live vertical list offset.
 * @param compactRowHeight - Measured compact row height; also the motion window.
 * @returns The compact row and translating block offsets (both negative).
 */
export const getPlaylistTopBlockMotion = (
  scrollY: number,
  compactRowHeight: number,
): { compactTranslateY: number; overlayTranslateY: number } => {
  'worklet'
  const progress = getProgress(scrollY, compactRowHeight)
  const translateY = -compactRowHeight * progress

  return { compactTranslateY: translateY, overlayTranslateY: translateY }
}

/**
 * Whether the compact row is scrolled far enough to stop accepting touches.
 * Worklet-safe: used by the hidden-state reaction.
 * @param scrollY - Live vertical list offset.
 * @param compactRowHeight - Measured compact row height; also the motion window.
 */
export const isPlaylistTopBlockHidden = (scrollY: number, compactRowHeight: number): boolean => {
  'worklet'
  return getProgress(scrollY, compactRowHeight) >= PLAYLIST_TOP_POINTER_HIDE_PROGRESS
}
