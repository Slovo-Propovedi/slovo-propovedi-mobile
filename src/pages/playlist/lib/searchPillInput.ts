import {
  isSearchPillRevealPull,
  SEARCH_PILL_PULL_ACTIVATION,
  SEARCH_PILL_TOP_EPSILON,
} from './searchPillStretch'

// Once revealed, the pill retracts only on a genuine downward move past this
// band. It is disjoint from the reveal threshold, so the two paths never share
// a boundary and a bounce cannot alternate the state.
export const SEARCH_PILL_COLLAPSE_OFFSET = 16

type ScrollPillAction = { type: 'collapse' } | { type: 'none' } | { type: 'reveal' }

/**
 * The scroll-driven branch of the single pill state machine. The pull gesture
 * owns the decision while it is active, so scroll events are no-ops for it and
 * the two inputs cannot race; the scroll path only serves iOS-style momentum
 * overscroll, with a deadband that keeps the Android edge-settle jitter from
 * committing a reveal. Nothing here moves the content: the pull is a
 * measurement, and only the pill's binary state changes.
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

  if (!isRevealed) {
    if (velocity < 0 && isSearchPillRevealPull(-offsetY)) return { type: 'reveal' }

    return { type: 'none' }
  }

  if (offsetY > SEARCH_PILL_COLLAPSE_OFFSET && velocity > 0 && isQueryEmpty)
    return { type: 'collapse' }

  return { type: 'none' }
}

type PullGesturePhase = 'activate' | 'fail' | 'wait'

/**
 * Arbitration for a touch over the scrolling list: the pull gesture may only
 * start when the list is at its top and the drag is deliberately downward;
 * everything else belongs to the list.
 * @param params - Touch travel since touch-down and the current list offset.
 * @param params.deltaY - Vertical travel since touch-down, positive downward.
 * @param params.offsetY - Current list offset; the pull only starts at the top.
 * @returns Whether to activate, fail (hand the touch to the list) or wait.
 */
export const resolvePullGesturePhase = ({
  deltaY,
  offsetY,
}: {
  deltaY: number
  offsetY: number
}): PullGesturePhase => {
  'worklet'
  if (offsetY > SEARCH_PILL_TOP_EPSILON) return 'fail'
  if (deltaY >= SEARCH_PILL_PULL_ACTIVATION) return 'activate'
  if (deltaY <= -SEARCH_PILL_PULL_ACTIVATION) return 'fail'

  return 'wait'
}
