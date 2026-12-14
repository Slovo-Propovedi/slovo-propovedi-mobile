import { TAB_BAR_ISLAND_HEIGHT_EXPANDED } from 'shared/ui/layout'

/** Pill height: the field mirrors the expanded tab-bar island. */
export const SEARCH_PILL_HEIGHT = TAB_BAR_ISLAND_HEIGHT_EXPANDED
// Breathing room below the header islands: shared by the revealed pill and the
// scroll-to-list anchor, so both land on the same line under the islands.
export const PLAYLIST_CONTENT_GAP = 8
// Raw pull distance that commits the pill reveal.
export const SEARCH_PILL_REVEAL_THRESHOLD = SEARCH_PILL_HEIGHT * 0.8
// Android reports a few px of negative offset while the edge effect settles.
// A pull shorter than this is momentum jitter, never a deliberate one.
const SEARCH_PILL_PULL_DEADBAND = 8
// Vertical travel that arms the pull gesture, so a tap or a horizontal swipe
// never steals the touch from the list.
export const SEARCH_PILL_PULL_ACTIVATION = SEARCH_PILL_PULL_DEADBAND
// The list is at its top when the offset is within this epsilon.
export const SEARCH_PILL_TOP_EPSILON = 0.5
// Non-oscillating settle for the completion growth and the collapse. No spring:
// the shape must come to rest static once it finishes growing or shrinking, and
// 220 ms reads as a deliberate reveal without feeling slow.
export const SEARCH_PILL_SETTLE_CONFIG = { duration: 220 }
// Content resistance factor: the pull travels far at first and then approaches
// the reserve asymptotically, so the cover never outruns its reserve.
const CONTENT_RESISTANCE_FACTOR = 1.5

// A viewport or header-measurement value that is not a finite non-negative
// number (NaN/undefined/Infinity) must never reach a style or transform: Yoga
// and Reanimated turn NaN into invisible or displaced subtrees.
const finiteNonNegative = (value: number): number =>
  Number.isFinite(value) && value > 0 ? value : 0

/**
 * Top edge of the revealed pill below the transparent native header: the anchor
 * line of the field and the bottom part of the cover reserve.
 * @param headerHeight - Native header height the field must clear.
 */
export const getSearchPillTopOffset = (headerHeight: number): number =>
  finiteNonNegative(headerHeight) + PLAYLIST_CONTENT_GAP

/**
 * Full height the revealed pill occupies at its final position: the native
 * header band, the content gap and the field. The cover reserves exactly this
 * much above its edge, so a full pull fits the whole field over cover artwork.
 * @param headerHeight - Native header height the field must clear.
 */
export const getSearchPillOccupiedHeight = (headerHeight: number): number =>
  getSearchPillTopOffset(headerHeight) + SEARCH_PILL_HEIGHT

const dampPull = (pull: number, resistance: number): number => {
  'worklet'

  return resistance * (1 - 1 / (1 + pull / resistance))
}

/**
 * Damped downward translation of the scroll content while the user pulls at the
 * list top. The content yields with diminishing returns and never travels past
 * the cover's top reserve, so the reserve always fills the vacated band.
 * @param pull - Positive downward pull distance in dp.
 * @param reserve - Cover top reserve in dp; the translation ceiling.
 * @returns Content translation in dp, 0 inside the jitter deadband.
 */
export const getContentPullTranslation = (pull: number, reserve: number): number => {
  'worklet'
  if (!Number.isFinite(pull) || !Number.isFinite(reserve) || reserve <= 0) return 0
  if (pull < SEARCH_PILL_PULL_DEADBAND) return 0

  const resistance = reserve * CONTENT_RESISTANCE_FACTOR

  return Math.min(dampPull(pull - SEARCH_PILL_PULL_DEADBAND, resistance), reserve)
}

/**
 * Finite non-negative pull translation capped at the cover reserve. Parses the
 * worklet inputs at the boundary: a non-finite mirror or reserve settles the
 * block at rest instead of turning its transform into NaN (which hides the
 * whole list subtree) or pushing it off screen.
 * @param pull - Downward pull translation in dp.
 * @param reserveHeight - Cover top reserve: the translation ceiling.
 * @returns Safe content translation in dp.
 */
export const clampPullTranslation = (pull: number, reserveHeight: number): number => {
  'worklet'
  if (!Number.isFinite(pull) || !Number.isFinite(reserveHeight)) return 0

  return Math.min(Math.max(pull, 0), Math.max(reserveHeight, 0))
}

/**
 * Non-negative pinned-pill scroll compensation. A non-finite scroll offset
 * leaves the pill at its anchor instead of producing a NaN translateY.
 * @param scrollY - Live list scroll offset in dp.
 * @returns Safe downward compensation in dp.
 */
export const getPinnedPillTranslation = (scrollY: number): number => {
  'worklet'
  if (!Number.isFinite(scrollY)) return 0

  return Math.max(scrollY, 0)
}

/**
 * Finite non-negative height of the revealed pill clip. A non-finite reveal
 * mirror keeps the clip closed instead of feeding NaN into layout.
 * @param revealHeight - Rendered pill height mirror in dp.
 * @returns Safe clip height in dp.
 */
export const getPillClipHeight = (revealHeight: number): number => {
  'worklet'
  if (!Number.isFinite(revealHeight)) return 0

  return Math.max(revealHeight, 0)
}

/**
 * Whether a pull is long enough to commit the pill reveal.
 * @param pull - Positive downward pull distance in dp.
 */
export const isSearchPillRevealPull = (pull: number): boolean => {
  'worklet'

  return pull >= SEARCH_PILL_REVEAL_THRESHOLD
}
