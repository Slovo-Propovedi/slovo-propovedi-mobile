import { atom, type Ctx } from '@reatom/framework'
import { makeMutable } from 'react-native-reanimated'
import { type QueuePagerPage } from './queuePager'
import { animateQueuePagerTo } from './queuePagerControls'

/**
 * Live pager progress of the fullscreen queue: 0 = queue page, 1 = history
 * page. Module-level like the queue scroll channel because the one player owns
 * the one pager and the gesture, wheel and back-cascade all share it.
 */
export const queuePagerProgressSv = makeMutable(0)

/**
 * Measured height of one pager page (the queue viewport), mirrored on the UI
 * thread so the persistent queue layers ride the pager column by the same
 * page-height term and clip at the same bottom edge.
 */
export const queuePagerPageHeightSv = makeMutable(0)

/** Settled page of the queue pager, read by the back/Escape cascade. */
export const queuePagerPageAtom = atom<QueuePagerPage>('queue', 'queuePagerPageAtom')

/**
 * Resets the queue pager to its queue page: used on closing the queue, on
 * collapsing the player and by the history → queue cascade step.
 * @param ctx - Reatom context for the page atom write.
 * @param animated - Whether to animate the return to the queue page.
 */
export const resetQueuePagerToQueue = (ctx: Ctx, animated: boolean): void => {
  animateQueuePagerTo(queuePagerProgressSv, 'queue', animated)
  queuePagerPageAtom(ctx, 'queue')
}
