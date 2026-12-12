// Downward travel before the close pan takes over: matches the old
// `activeOffsetY` so a drag still has to be clearly vertical-down first.
export const CLOSE_PAN_ACTIVATION_OFFSET = 15

// The inline list owns a downward drag as soon as it has left the very top: any
// real offset means there is content to scroll back into view.
export const PLAYLIST_SCROLLED_THRESHOLD = 1

type ClosePanDecision = 'activate' | 'fail' | 'wait'

/**
 * Whether the fullscreen close pan should take the gesture over from the inline
 * queue. The decision is a pure function of the current list offset and the drag
 * travel, so the gesture worklet needs no layout state: a downward drag over a
 * scrolled queue must FAIL (the native list scrolls it back up), a downward drag
 * at the top activates the existing close cascade, and an upward drag always
 * belongs to the list.
 * @param params - Current queue state and the finger travel.
 * @param params.isPlaylistOpen - Whether the inline queue is the visible list mode.
 * @param params.scrollY - Live list offset; above the threshold the list is scrolled.
 * @param params.translationY - Finger travel since the gesture began, in dp.
 * @returns `activate` to start closing, `fail` to hand the gesture to the list,
 * `wait` while the travel is still below the activation offset.
 */
export const getClosePanDecision = ({
  isPlaylistOpen,
  scrollY,
  translationY,
}: {
  isPlaylistOpen: boolean
  scrollY: number
  translationY: number
}): ClosePanDecision => {
  'worklet'
  // An upward drag is never a close: the list keeps it (or nothing happens).
  if (translationY <= -CLOSE_PAN_ACTIVATION_OFFSET) return 'fail'
  // Too short to tell yet.
  if (translationY < CLOSE_PAN_ACTIVATION_OFFSET) return 'wait'
  // A scrolled queue owns the downward drag: this is a scroll back to the top.
  if (isPlaylistOpen && scrollY > PLAYLIST_SCROLLED_THRESHOLD) return 'fail'

  return 'activate'
}
