import { SEARCH_PILL_PULL_ACTIVATION, SEARCH_PILL_TOP_EPSILON } from './searchPillStretch'

// Once revealed, the pill retracts only on a genuine downward move past this
// band. It is disjoint from the reveal threshold, so the two paths never share
// a boundary and a bounce cannot alternate the state.
export const SEARCH_PILL_COLLAPSE_OFFSET = 16

type ScrollPillAction = { type: 'collapse' } | { type: 'none' }

/**
 * Whether a scroll event is the genuine downward move past the collapse band:
 * not owned by the pull gesture, far enough from the top and moving down. It
 * also dismisses the focused field, so it stays query-independent.
 * @param params - Scroll event inputs read by the worklet.
 * @param params.isPullGestureActive - Whether the pull gesture owns the pull.
 * @param params.offsetY - List content offset; negative above the top.
 * @param params.velocity - Direction velocity, positive downward.
 */
export const isScrollDownPastPillBand = ({
  isPullGestureActive,
  offsetY,
  velocity,
}: {
  isPullGestureActive: boolean
  offsetY: number
  velocity: number
}): boolean => {
  'worklet'

  return !isPullGestureActive && offsetY > SEARCH_PILL_COLLAPSE_OFFSET && velocity > 0
}

/**
 * The scroll-driven branch of the single pill state machine. Scroll events may
 * only retract an already revealed pill: the reveal decision belongs to the
 * active pull gesture alone, so momentum and rubber-band overscroll after a
 * release can never open the field. The pull gesture's own scroll events are
 * no-ops while it is active, so the two inputs cannot race.
 * @param params - Current pill state and the scroll event's offset/velocity.
 * @param params.isPullGestureActive - Whether the pull gesture owns the pull.
 * @param params.isQueryEmpty - Whether the pill query is empty.
 * @param params.isRevealed - Whether the pill reveal is committed.
 * @param params.offsetY - List content offset; negative above the top.
 * @param params.velocity - Direction velocity, positive downward.
 * @returns What the scroll worklet should do with the pill.
 */
export const resolveScrollPillAction = ({
  isPullGestureActive,
  isQueryEmpty,
  isRevealed,
  offsetY,
  velocity,
}: {
  isPullGestureActive: boolean
  isQueryEmpty: boolean
  isRevealed: boolean
  offsetY: number
  velocity: number
}): ScrollPillAction => {
  'worklet'
  if (isPullGestureActive) return { type: 'none' }
  if (!isRevealed) return { type: 'none' }

  if (isScrollDownPastPillBand({ isPullGestureActive, offsetY, velocity }) && isQueryEmpty)
    return { type: 'collapse' }

  return { type: 'none' }
}

type PullGesturePhase = 'activate' | 'fail' | 'wait'

/**
 * Arbitration for a touch over the scrolling list: the pull gesture may only
 * start when the list has something to search, is at its top and the drag is
 * deliberately downward; everything else belongs to the list.
 * @param params - Touch travel since touch-down, the current list offset and
 *   whether the playlist has no sermons.
 * @param params.deltaY - Vertical travel since touch-down, positive downward.
 * @param params.isListEmpty - Whether the playlist has no sermons; no search.
 * @param params.offsetY - Current list offset; the pull only starts at the top.
 * @returns Whether to activate, fail (hand the touch to the list) or wait.
 */
export const resolvePullGesturePhase = ({
  deltaY,
  isListEmpty,
  offsetY,
}: {
  deltaY: number
  isListEmpty: boolean
  offsetY: number
}): PullGesturePhase => {
  'worklet'
  if (isListEmpty) return 'fail'
  if (offsetY > SEARCH_PILL_TOP_EPSILON) return 'fail'
  if (deltaY >= SEARCH_PILL_PULL_ACTIVATION) return 'activate'
  if (deltaY <= -SEARCH_PILL_PULL_ACTIVATION) return 'fail'

  return 'wait'
}
