import { useCtx } from '@reatom/npm-react'
import { useEffect, useLayoutEffect } from 'react'
import { type SharedValue } from 'react-native-reanimated'
import { queuePagerPageAtom } from '../../model/queuePagerState'

interface HistoryScrollHandle {
  scrollToOffset: (params: { animated?: boolean; offset: number }) => void
}

/**
 * Rest states the inverted history list at its bottom (offset 0 = newest row)
 * whenever the pager opens the history page. The page stays mounted while the
 * queue is visible, so a history list scrolled down to older entries would
 * otherwise reopen away from its anchor; the shared offset is cleared too so
 * the pull gate sees the history at its bottom and the next pull opens the
 * queue on the first swipe. Runs synchronously on the page switch, before the
 * pre-paint frame. Mount also resets the shared offset (a fresh list starts at
 * its bottom anchor) without touching the native scroll position.
 * @param listRef - Handle of the mounted history list.
 * @param scrollY - Live history scroll offset shared with the pager gesture.
 */
export const useHistoryPageOpenReset = (
  listRef: React.RefObject<HistoryScrollHandle | null>,
  scrollY: SharedValue<number>,
) => {
  const ctx = useCtx()

  useLayoutEffect(() => {
    // eslint-disable-next-line react-hooks/immutability -- Reanimated shared value: pre-paint reset of the scroll channel
    scrollY.value = 0
  }, [scrollY])

  useEffect(() => {
    let wasHistory = false

    return ctx.subscribe(queuePagerPageAtom, page => {
      const isOpen = !wasHistory && page === 'history'
      wasHistory = page === 'history'
      if (!isOpen) return

      scrollY.value = 0
      listRef.current?.scrollToOffset({ animated: false, offset: 0 })
    })
  }, [ctx, listRef, scrollY])
}
