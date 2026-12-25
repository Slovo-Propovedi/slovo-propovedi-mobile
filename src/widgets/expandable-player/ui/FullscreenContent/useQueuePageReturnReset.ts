import { useCtx } from '@reatom/npm-react'
import { useEffect } from 'react'
import { type SharedValue } from 'react-native-reanimated'
import { queuePagerPageAtom } from '../../model/queuePagerState'

interface QueueScrollHandle {
  scrollToOffset: (params: { animated?: boolean; offset: number }) => void
}

/**
 * Rest states the queue page when the pager returns from history. The queue
 * page stays mounted during the history visit, so a queue scrolled before
 * leaving would otherwise come back with the compact cover still hidden above
 * the viewport. Runs synchronously on the page switch (before the pre-paint
 * frame) and clears the shared scroll channel so the band copy and the pull
 * gate see the queue at its top.
 * @param listRef - Handle of the mounted queue list.
 * @param scrollY - Live queue scroll offset shared with the pager gesture.
 */
export const useQueuePageReturnReset = (
  listRef: React.RefObject<null | QueueScrollHandle>,
  scrollY: SharedValue<number>,
) => {
  const ctx = useCtx()

  useEffect(() => {
    let wasHistory = false

    return ctx.subscribe(queuePagerPageAtom, page => {
      const isReturn = wasHistory && page === 'queue'
      wasHistory = page === 'history'
      if (!isReturn) return

      scrollY.value = 0
      listRef.current?.scrollToOffset({ animated: false, offset: 0 })
    })
  }, [ctx, listRef, scrollY])
}
