import { type SharedValue, withSpring, withTiming } from 'react-native-reanimated'
import {
  getPagerRestProgress,
  getPagerSwitchTarget,
  QUEUE_PAGER_SWITCH_DURATION_MS,
  QUEUE_PAGER_SWITCH_EASING,
  type QueuePagerPage,
} from './queuePager'

/**
 * Animates the pager to a page: switching runs a fast ease-out timing, a
 * return to rest (or a direct reset) lands on the page's rest progress.
 * Worklet-safe: called from the pager pan gesture and JS controls.
 * @param progress - Pager progress shared value.
 * @param page - Target page.
 * @param animated - Whether to time-animate (false snaps immediately).
 */
export const animateQueuePagerTo = (
  progress: SharedValue<number>,
  page: QueuePagerPage,
  animated: boolean,
): void => {
  'worklet'
  const target = getPagerRestProgress(page)
  progress.value = animated
    ? withTiming(target, {
        duration: QUEUE_PAGER_SWITCH_DURATION_MS,
        easing: QUEUE_PAGER_SWITCH_EASING,
      })
    : target
}

/**
 * Fast ease-out switch to the other page from the current one.
 * @param progress - Pager progress shared value.
 * @param page - Page the gesture started on.
 */
export const switchQueuePager = (progress: SharedValue<number>, page: QueuePagerPage): void => {
  'worklet'
  progress.value = withTiming(getPagerSwitchTarget(page), {
    duration: QUEUE_PAGER_SWITCH_DURATION_MS,
    easing: QUEUE_PAGER_SWITCH_EASING,
  })
}

/**
 * Springs the pager back to the page it started from after a sub-threshold pull.
 * @param progress - Pager progress shared value.
 * @param page - Page the gesture started on.
 */
export const springBackQueuePager = (progress: SharedValue<number>, page: QueuePagerPage): void => {
  'worklet'
  progress.value = withSpring(getPagerRestProgress(page), { damping: 20, stiffness: 220 })
}
