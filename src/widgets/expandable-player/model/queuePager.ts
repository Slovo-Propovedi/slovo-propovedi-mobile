import { Easing } from 'react-native-reanimated'

export type QueuePagerPage = 'history' | 'queue'

/** Downward pull distance in dp that switches the visible page on release. */
export const QUEUE_PAGER_PAGE_SWITCH_THRESHOLD = 80
/** Downward flick velocity in dp/s that switches the visible page on release. */
export const QUEUE_PAGER_SWITCH_VELOCITY = 500
/** Duration of the page-switch animation (fast ease-out). */
export const QUEUE_PAGER_SWITCH_DURATION_MS = 250
/** Downward drag travel before the pager pan takes the gesture over. */
export const QUEUE_PAGER_ACTIVATION_OFFSET = 15
/** Offset tolerance (dp) within which a settling list still counts as at its top. */
export const QUEUE_PAGER_TOP_EPSILON = 8

type PagerGestureDecision = 'activate' | 'fail' | 'wait'

/**
 * Whether the list offset sits at the pull anchor within the settle tolerance
 * (queue content top, inverted history bottom). Worklet-safe.
 * @param scrollY - Live list offset.
 */
export const isQueuePagerAtTop = (scrollY: number): boolean => {
  'worklet'

  return scrollY <= QUEUE_PAGER_TOP_EPSILON
}

/**
 * Vertical offset of the two-page column inside the queue viewport, as a
 * percentage of the column's own height: progress 0 puts the queue at rest
 * (`-50%`, history hidden above) and increasing progress slides the column down
 * so history enters from above (`0%`, queue hidden below). Resolving against
 * the laid-out height keeps the translation and the pages from disagreeing.
 * @param progress - Pager progress: 0 = queue, 1 = history.
 * @returns TranslateY of the column, as a percentage of its height.
 */
export const getQueuePagerTranslateYPercent = (progress: number): string => {
  'worklet'
  const clamped = Math.min(Math.max(progress, 0), 1)
  const offset = Math.round((1 - clamped) * 50 * 1e4) / 1e4

  return `${offset === 0 ? 0 : -offset}%`
}

/**
 * Whether the pager pan takes over from the list: downward at the anchor
 * activates, upward fails to the list, and downward while still scrolled waits
 * so the native list keeps the scroll and the same pull lands on the anchor.
 * @param params - Live list offset and finger travel since touch-down, in dp.
 * @param params.scrollY - Live offset of the active page's list.
 * @param params.translationY - Finger travel since touch-down, in dp.
 */
export const getPagerGestureDecision = ({
  scrollY,
  translationY,
}: {
  scrollY: number
  translationY: number
}): PagerGestureDecision => {
  'worklet'
  if (translationY <= -QUEUE_PAGER_ACTIVATION_OFFSET) return 'fail'
  if (translationY < QUEUE_PAGER_ACTIVATION_OFFSET) return 'wait'
  if (!isQueuePagerAtTop(scrollY)) return 'wait'

  return 'activate'
}

/**
 * Pager progress that follows the finger during a pull: the queue drags it up
 * from 0, the history drags it down from 1, so a downward pull at either
 * page's anchor moves toward the other page.
 * @param params - Active page, measured viewport height and drag travel.
 * @param params.page - Page the gesture started on.
 * @param params.pageHeight - Height of one page, in dp (0 before layout).
 * @param params.translationY - Downward finger travel, in dp.
 */
export const getPagerDragProgress = ({
  page,
  pageHeight,
  translationY,
}: {
  page: QueuePagerPage
  pageHeight: number
  translationY: number
}): number => {
  'worklet'
  if (pageHeight <= 0) return page === 'queue' ? 0 : 1
  const raw = page === 'queue' ? translationY / pageHeight : 1 - translationY / pageHeight

  return Math.min(Math.max(raw, 0), 1)
}

/**
 * Release decision of a pager pull: past the distance threshold or a fast
 * downward flick switches the page, otherwise it springs back.
 * @param params - Pull distance and release velocity.
 * @param params.translationY - Total downward drag travel, in dp.
 * @param params.velocityY - Release velocity along the vertical axis, in dp/s.
 */
export const getPagerPullDecision = ({
  translationY,
  velocityY,
}: {
  translationY: number
  velocityY: number
}): 'back' | 'switch' => {
  'worklet'
  return translationY >= QUEUE_PAGER_PAGE_SWITCH_THRESHOLD ||
    velocityY >= QUEUE_PAGER_SWITCH_VELOCITY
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

export const getPagerSwitchTarget = (page: QueuePagerPage): number => {
  'worklet'
  return page === 'queue' ? 1 : 0
}

/** Shared easing of the page-switch timing and the spring-back curve duration. */
export const QUEUE_PAGER_SWITCH_EASING = Easing.out(Easing.cubic)
