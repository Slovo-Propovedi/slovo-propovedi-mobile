import { TAB_BAR_ISLAND_HEIGHT_EXPANDED } from 'shared/ui/layout'

/** Pill height: the field mirrors the expanded tab-bar island. */
export const SEARCH_PILL_HEIGHT = TAB_BAR_ISLAND_HEIGHT_EXPANDED
// Breathing room below the header islands: shared by the revealed pill and the
// scroll-to-list anchor, so both land on the same line under the islands.
export const PLAYLIST_CONTENT_GAP = 8
// Raw pull distance that commits the pill reveal.
export const SEARCH_PILL_REVEAL_THRESHOLD = SEARCH_PILL_HEIGHT * 0.8
// The pill itself never animates: crossing the threshold only starts this short
// pause, and the finished field then appears in one commit. The pause keeps the
// reveal from popping out under the finger and reads as a deliberate release.
export const SEARCH_PILL_REVEAL_DELAY_MS = 250
// Android reports a few px of negative offset while the edge effect settles.
// A pull shorter than this is momentum jitter, never a deliberate one.
export const SEARCH_PILL_PULL_DEADBAND = 8
// Vertical travel that arms the pull gesture, so a tap or a horizontal swipe
// never steals the touch from the list.
export const SEARCH_PILL_PULL_ACTIVATION = SEARCH_PILL_PULL_DEADBAND
// The list is at its top when the offset is within this epsilon.
export const SEARCH_PILL_TOP_EPSILON = 0.5

/**
 * Whether a pull is long enough to commit the pill reveal.
 * @param pull - Positive downward pull distance in dp.
 */
export const isSearchPillRevealPull = (pull: number): boolean => {
  'worklet'

  return pull >= SEARCH_PILL_REVEAL_THRESHOLD
}
