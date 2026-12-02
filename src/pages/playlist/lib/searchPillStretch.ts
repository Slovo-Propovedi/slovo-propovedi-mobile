import { TAB_BAR_ISLAND_HEIGHT_EXPANDED } from 'shared/ui/layout'

/** Pill height: the field mirrors the expanded tab-bar island. */
export const SEARCH_PILL_HEIGHT = TAB_BAR_ISLAND_HEIGHT_EXPANDED
// Rubber-band stiffness of the taffy pull: the exposed distance approaches K
// asymptotically, so the first dp of the pull travel far and the rest barely
// moves. K = 1.5 pill heights keeps the peeking edge readable before the snap.
export const SEARCH_PILL_STRETCH_K = SEARCH_PILL_HEIGHT * 1.5
// Raw overscroll distance that releases the pill fully into place.
export const SEARCH_PILL_REVEAL_THRESHOLD = SEARCH_PILL_HEIGHT * 0.8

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
