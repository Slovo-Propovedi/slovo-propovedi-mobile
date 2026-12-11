// Scroll distance past the list top at which the inline queue's top block
// (compact cover row, playlist header, mode row) starts hiding.
export const PLAYLIST_TOP_HIDE_START = 32

// Scroll distance over which the block fades out once the start is crossed.
export const PLAYLIST_TOP_HIDE_DISTANCE = 32

// Upward drift of the block at full hide, so it leaves with the list instead of
// dissolving in place.
export const PLAYLIST_TOP_HIDE_LIFT = 12

const clamp01 = (value: number): number => {
  'worklet'
  return Math.min(Math.max(value, 0), 1)
}

/**
 * Pose of the inline queue's top block as a pure function of the list offset.
 *
 * The block stays fully visible through the start threshold and over any
 * overscroll above the list top, then fades and drifts up over the fade window;
 * from one window past the start it stays fully hidden. Pure and symmetric, so
 * scrolling back to the top restores the block through the same ramp.
 *
 * Worklet-safe: used directly by the animated style.
 * @param scrollY - Live vertical list offset.
 * @returns Block opacity and its upward transform.
 */
export const getPlaylistTopBlockMotion = (
  scrollY: number,
): { opacity: number; translateY: number } => {
  'worklet'
  const progress = clamp01((scrollY - PLAYLIST_TOP_HIDE_START) / PLAYLIST_TOP_HIDE_DISTANCE)

  return {
    opacity: 1 - progress,
    translateY: -PLAYLIST_TOP_HIDE_LIFT * progress,
  }
}

/**
 * Whether the top block is fully faded out, i.e. Must stop accepting touches.
 * Worklet-safe: used by the hidden-state reaction.
 * @param scrollY - Live vertical list offset.
 */
export const isPlaylistTopBlockHidden = (scrollY: number): boolean => {
  'worklet'
  return scrollY >= PLAYLIST_TOP_HIDE_START + PLAYLIST_TOP_HIDE_DISTANCE
}
