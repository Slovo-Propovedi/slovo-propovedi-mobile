import { Easing } from 'react-native-reanimated'

export type QueuePagerPage = 'history' | 'queue'

// Page-switch thresholds: pull distance (dp) or release flick velocity (dp/s)
// toward the other page switches; activation offset (dp) before the pan takes
// over; anchor settle tolerance (dp).
export const QUEUE_PAGER_PAGE_SWITCH_THRESHOLD = 80
export const QUEUE_PAGER_SWITCH_VELOCITY = 500
export const QUEUE_PAGER_SWITCH_DURATION_MS = 250
export const QUEUE_PAGER_ACTIVATION_OFFSET = 15
export const QUEUE_PAGER_TOP_EPSILON = 8

type PagerGestureDecision = 'activate' | 'fail' | 'wait'

/**
 * Sign of finger travel revealing the other page (down queue, up history).
 * @param page - Page the gesture started on.
 */
const revealDirection = (page: QueuePagerPage): number => {
  'worklet'
  return page === 'queue' ? 1 : -1
}

/**
 * Whether a list offset sits at the pull anchor within tolerance. Worklet-safe.
 * @param scrollY - Live offset of the list, in dp.
 */
export const isQueuePagerAtTop = (scrollY: number): boolean => {
  'worklet'

  return scrollY <= QUEUE_PAGER_TOP_EPSILON
}

/**
 * Column translateY as a percentage of its height (`-50%` queue rest, `0%` history rest).
 * @param progress - Pager progress: 0 = queue, 1 = history.
 */
export const getQueuePagerTranslateYPercent = (progress: number): string => {
  'worklet'
  const clamped = Math.min(Math.max(progress, 0), 1)
  const offset = Math.round((1 - clamped) * 50 * 1e4) / 1e4

  return `${offset === 0 ? 0 : -offset}%`
}

/**
 * Whether the pager pan takes over: reveal travel at the anchor activates, the
 * opposite fails, a scrolled list waits, and history downward drags fail.
 * @param page - Page the gesture started on.
 * @param scrollY - Live offset of the active page's list, in dp.
 * @param translationY - Downward-positive finger travel since touch-down, in dp.
 */
export const getPagerGestureDecision = (
  page: QueuePagerPage,
  scrollY: number,
  translationY: number,
): PagerGestureDecision => {
  'worklet'
  if (page === 'history' && translationY > 0) return 'fail'

  const reveal = translationY * revealDirection(page)
  if (page === 'queue' && reveal <= -QUEUE_PAGER_ACTIVATION_OFFSET) return 'fail'
  if (reveal < QUEUE_PAGER_ACTIVATION_OFFSET) return 'wait'
  if (!isQueuePagerAtTop(scrollY)) return 'wait'

  return 'activate'
}

/**
 * Pager progress following the finger (queue pulls up from 0, history down from 1).
 * @param page - Page the gesture started on.
 * @param pageHeight - Height of one page, in dp (0 before layout).
 * @param translationY - Downward-positive finger travel since touch-down, in dp.
 */
export const getPagerDragProgress = (
  page: QueuePagerPage,
  pageHeight: number,
  translationY: number,
): number => {
  'worklet'
  const rest = page === 'queue' ? 0 : 1
  if (pageHeight <= 0) return rest
  const raw = rest + translationY / pageHeight

  return Math.min(Math.max(raw, 0), 1)
}

/**
 * Release decision: reveal travel past the threshold or a fast flick switches.
 * @param page - Page the gesture started on.
 * @param translationY - Total downward-positive drag travel, in dp.
 * @param velocityY - Release vertical velocity in the reveal axis, in dp/s.
 */
export const getPagerPullDecision = (
  page: QueuePagerPage,
  translationY: number,
  velocityY: number,
): 'back' | 'switch' => {
  'worklet'
  const direction = revealDirection(page)
  const reveal = translationY * direction
  const revealVelocity = velocityY * direction

  return reveal >= QUEUE_PAGER_PAGE_SWITCH_THRESHOLD ||
    revealVelocity >= QUEUE_PAGER_SWITCH_VELOCITY
    ? 'switch'
    : 'back'
}

/**
 * Rest progress of the page: 0 = queue, 1 = history.
 * @param page - Page to inspect.
 */
export const getPagerRestProgress = (page: QueuePagerPage): number => {
  'worklet'
  return page === 'queue' ? 0 : 1
}

/**
 * Target progress of a page switch.
 * @param page - Page the switch starts from.
 */
export const getPagerSwitchTarget = (page: QueuePagerPage): number => {
  'worklet'
  return page === 'queue' ? 1 : 0
}

/** Shared easing of the page-switch timing and the spring-back curve duration. */
export const QUEUE_PAGER_SWITCH_EASING = Easing.out(Easing.cubic)
