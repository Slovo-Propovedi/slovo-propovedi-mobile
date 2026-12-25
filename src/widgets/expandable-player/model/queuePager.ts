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
const QUEUE_SCROLLED_THRESHOLD = 1

type PagerGestureDecision = 'activate' | 'fail' | 'wait'

/**
 * Vertical offset of the two-page column inside the queue viewport. The
 * column holds the history page above the queue; at progress 0 the queue is
 * at rest in the viewport, and increasing progress slides the whole column
 * down so the history enters from the top while the queue leaves below.
 * @param progress - Pager progress: 0 = queue, 1 = history.
 * @param pageHeight - Height of one page (the queue viewport).
 * @returns TranslateY of the column, in dp.
 */
export const getQueuePagerTranslateY = (progress: number, pageHeight: number): number => {
  'worklet'
  const clamped = Math.min(Math.max(progress, 0), 1)
  const translateY = -(1 - clamped) * pageHeight

  return translateY === 0 ? 0 : translateY
}

/**
 * Whether the fullscreen pager pan should take the gesture over from the
 * active page's list. Only a downward drag at the scroll top pulls the other
 * page in; upward drags and drags on a scrolled list belong to the list.
 * @param params - Current list offset and finger travel.
 * @param params.scrollY - Live offset of the active page's list.
 * @param params.translationY - Finger travel since the gesture began, in dp.
 * @returns `activate` to drive the pager, `fail` to hand the gesture to the list.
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
  if (scrollY > QUEUE_SCROLLED_THRESHOLD) return 'fail'

  return 'activate'
}

/**
 * Pager progress that follows the finger during a pull: the queue page drags
 * progress up from 0, the history page drags it down from 1, so a downward
 * pull at the top of either page moves toward the other page.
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
 * Release decision of a pager pull: a pull past the distance threshold or a
 * fast downward flick switches the page, otherwise it springs back.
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
