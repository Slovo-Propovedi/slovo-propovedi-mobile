import { TAB_BAR_ISLAND_HEIGHT_EXPANDED } from 'shared/ui/layout'

/** Pill height: the field mirrors the expanded tab-bar island. */
export const SEARCH_PILL_HEIGHT = TAB_BAR_ISLAND_HEIGHT_EXPANDED
// Breathing room below the header islands: shared by the revealed pill and the
// scroll-to-list anchor, so both land on the same line under the islands.
export const PLAYLIST_CONTENT_GAP = 8
// Rubber-band stiffness of the content resistance: the translated distance
// approaches K asymptotically, so the first dp of the pull travel far and the
// rest barely moves. K = 1.5 pill heights keeps the yield readable before the
// release.
export const CONTENT_PULL_RESISTANCE_K = SEARCH_PILL_HEIGHT * 1.5
// Raw pull distance that releases the pill fully into place.
export const SEARCH_PILL_REVEAL_THRESHOLD = SEARCH_PILL_HEIGHT * 0.8
// Android reports a few px of negative offset while the edge effect settles.
// A pull shorter than this is momentum jitter, never a deliberate one: the old
// path stretched a sliver at the screen top from it.
export const SEARCH_PILL_PULL_DEADBAND = 8
// Vertical travel that arms the pull gesture, so a tap or a horizontal swipe
// never steals the touch from the list.
export const SEARCH_PILL_PULL_ACTIVATION = SEARCH_PILL_PULL_DEADBAND
// The list is at its top when the offset is within this epsilon.
export const SEARCH_PILL_TOP_EPSILON = 0.5
export const CONTENT_PULL_SPRING = { damping: 18, stiffness: 220 }

/**
 * Dampened downward translation of the scroll content while the user pulls at
 * the list top. The content yields with diminishing returns
 * (`K * (1 - 1/(1 + pull/K))`) and never travels farther than the pill height,
 * so the synthetic resistance stays comparable to the native rubber band and
 * does not fight it. Declared as a worklet so the pull gesture and the scroll
 * handler can both map on the UI thread.
 * @param pull - Positive downward pull distance in dp.
 * @returns Content translation in dp, 0 inside the jitter deadband.
 */
export const getContentPullTranslation = (pull: number): number => {
  'worklet'
  if (pull < SEARCH_PILL_PULL_DEADBAND) return 0

  const damped = CONTENT_PULL_RESISTANCE_K * (1 - 1 / (1 + pull / CONTENT_PULL_RESISTANCE_K))

  return Math.min(damped, SEARCH_PILL_HEIGHT)
}

/**
 * Whether a pull is long enough to release the pill into place.
 * @param pull - Positive downward pull distance in dp.
 */
export const isSearchPillRevealPull = (pull: number): boolean => {
  'worklet'

  return pull >= SEARCH_PILL_REVEAL_THRESHOLD
}
