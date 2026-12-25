import { action, atom } from '@reatom/framework'

/**
 * Session-level warm flag of the inline queue list: false until the first
 * queue open has mounted and its morph settled, then true for the rest of the
 * app session. Collapse → re-expand keeps the queue warmed (the cover hashes
 * already sit in the BlurHash LRU), so only the first open cascades.
 */
export const isQueueListWarmedAtom = atom(false, 'isQueueListWarmedAtom')

export const markQueueListWarmed = action(ctx => {
  if (ctx.get(isQueueListWarmedAtom)) return

  isQueueListWarmedAtom(ctx, true)
}, 'markQueueListWarmed')
