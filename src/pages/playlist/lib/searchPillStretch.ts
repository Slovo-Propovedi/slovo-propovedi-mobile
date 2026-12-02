import { TAB_BAR_ISLAND_HEIGHT_EXPANDED } from 'shared/ui/layout'

/** Pill height: the field mirrors the expanded tab-bar island. */
export const SEARCH_PILL_HEIGHT = TAB_BAR_ISLAND_HEIGHT_EXPANDED
// Breathing room below the header islands: shared by the revealed pill and the
// scroll-to-list anchor, so both land on the same line under the islands.
export const PLAYLIST_CONTENT_GAP = 8
// Rubber-band stiffness of the taffy pull: the exposed distance approaches K
// asymptotically, so the first dp of the pull travel far and the rest barely
// moves. K = 1.5 pill heights keeps the peeking edge readable before the snap.
export const SEARCH_PILL_STRETCH_K = SEARCH_PILL_HEIGHT * 1.5
// Raw pull distance that releases the pill fully into place.
export const SEARCH_PILL_REVEAL_THRESHOLD = SEARCH_PILL_HEIGHT * 0.8
// Android reports a few px of negative offset while the edge effect settles.
// A pull shorter than this is momentum jitter, never a deliberate one: the old
// path stretched from it and blinked a sliver at the screen top.
export const SEARCH_PILL_PULL_DEADBAND = 8
// Vertical travel that arms the pull gesture, so a tap or a horizontal swipe
// never steals the touch from the list.
export const SEARCH_PILL_PULL_ACTIVATION = SEARCH_PILL_PULL_DEADBAND
// The list is at its top when the offset is within this epsilon.
export const SEARCH_PILL_TOP_EPSILON = 0.5
export const SEARCH_PILL_SPRING = { damping: 18, stiffness: 220 }

/**
 * Dampened pull distance of the playlist search pill. Grows with diminishing
 * returns (`K * (1 - 1/(1 + pull/K))`) and never exceeds the pill height.
 * Declared as a worklet so the scroll handler can call it on the UI thread.
 * @param overscroll - Raw pull distance above the list top (negative offset).
 * @returns Exposed pill height in dp, 0 while the list is not overscrolled.
 */
export const getSearchPillStretch = (overscroll: number): number => {
  'worklet'
  if (overscroll <= 0) return 0

  const damped = SEARCH_PILL_STRETCH_K * (1 - 1 / (1 + overscroll / SEARCH_PILL_STRETCH_K))

  return Math.min(damped, SEARCH_PILL_HEIGHT)
}

/**
 * Pull distance of either input (scroll overscroll or the pull gesture) mapped
 * onto the exposed pill height. Pulls inside the deadband stay fully retracted.
 * @param pull - Positive downward pull distance in dp.
 * @returns Exposed pill height in dp.
 */
export const getSearchPillPullStretch = (pull: number): number => {
  'worklet'
  if (pull < SEARCH_PILL_PULL_DEADBAND) return 0

  return getSearchPillStretch(pull)
}

/**
 * Whether a pull is long enough to release the pill into place.
 * @param pull - Positive downward pull distance in dp.
 */
export const isSearchPillRevealPull = (pull: number): boolean => {
  'worklet'

  return pull >= SEARCH_PILL_REVEAL_THRESHOLD
}
