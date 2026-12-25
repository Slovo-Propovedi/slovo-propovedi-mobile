import { useCallback, useEffect, useState } from 'react'
import { useDebounce } from 'shared/lib/hooks/useDebounce'

export const HISTORY_PREWARM_DELAY_MS = 200

/**
 * Prewarms the history page of the queue pager only after the queue morph has
 * settled: the deferred mount keeps the opening critical path free of the
 * history list subtree, yet the page is ready by the time the pull reveals it.
 * A pending prewarm is canceled on unmount or when a new morph starts (a close
 * must not mount history behind the user's back), and once mounted the page
 * stays prewarmed for the rest of the pager's life.
 * @param isMorphing - Whether the cover/queue morph is still in flight.
 */
export const useHistoryPrewarm = (isMorphing: boolean): boolean => {
  const [isHistoryReady, setIsHistoryReady] = useState(false)
  const markReady = useCallback(() => setIsHistoryReady(true), [])
  const schedulePrewarm = useDebounce(markReady, HISTORY_PREWARM_DELAY_MS)

  useEffect(() => {
    if (isHistoryReady || isMorphing) return
    schedulePrewarm()
    return () => schedulePrewarm.clear()
  }, [isHistoryReady, isMorphing, schedulePrewarm])

  return isHistoryReady
}
