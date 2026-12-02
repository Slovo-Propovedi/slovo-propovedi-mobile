import {
  getContentPullTranslation,
  isSearchPillRevealPull,
  SEARCH_PILL_PULL_ACTIVATION,
  SEARCH_PILL_PULL_DEADBAND,
  SEARCH_PILL_TOP_EPSILON,
} from './searchPillStretch'

// Once revealed, the pill retracts only on a genuine downward move past this
// band. It is disjoint from the reveal threshold, so the two paths never share
// a boundary and a bounce cannot alternate the state.
export const SEARCH_PILL_COLLAPSE_OFFSET = 16

type ScrollPillAction =
  | { translation: number; type: 'yield' }
  | { type: 'collapse' }
  | { type: 'none' }
  | { type: 'reveal' }

/**
 * The scroll-driven branch of the single pill state machine. The pull gesture
 * owns the content yield while it is active, so scroll events are no-ops for
 * it and the two inputs cannot race; the scroll path only serves iOS-style
 * momentum overscroll, with a deadband that keeps the Android edge-settle
 * jitter from moving the content.
 * @param params - Current pill state and the scroll event's offset/velocity.
 * @param params.currentPull - Current content translation, `> 0` while yielded.
 * @param params.isPullGestureActive - Whether the pull gesture owns the yield.
 * @param params.isQueryEmpty - Whether the pill query is empty.
 * @param params.isRevealed - Whether the pill is fully revealed.
 * @param params.offsetY - List content offset; negative above the top.
 * @param params.velocity - Direction velocity, positive downward.
 * @returns What the scroll worklet should do with the content and the pill.
 */
export const resolveScrollPillAction = ({
  currentPull,
  isPullGestureActive,
  isQueryEmpty,
  isRevealed,
  offsetY,
  velocity,
}: {
  currentPull: number
  isPullGestureActive: boolean
  isQueryEmpty: boolean
  isRevealed: boolean
  offsetY: number
  velocity: number
}): ScrollPillAction => {
  'worklet'
  if (isPullGestureActive) return { type: 'none' }

  const pull = -offsetY
  const isMovingUp = velocity < 0
  const isMovingDown = velocity > 0

  if (!isRevealed && isMovingUp) {
    if (isSearchPillRevealPull(pull)) return { type: 'reveal' }
    if (pull >= SEARCH_PILL_PULL_DEADBAND)
      return { translation: getContentPullTranslation(pull), type: 'yield' }
  }

  if (isRevealed) {
    if (offsetY > SEARCH_PILL_COLLAPSE_OFFSET && isMovingDown && isQueryEmpty)
      return { type: 'collapse' }

    return { type: 'none' }
  }

  if (currentPull > 0 && !isMovingUp) return { type: 'collapse' }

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
