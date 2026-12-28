import { useAction, useCtx } from '@reatom/npm-react'
import { useEffect, useState } from 'react'
import { isQueueListWarmedAtom, markQueueListWarmed } from './queueListWarmed'

/**
 * Selects the queue list's open mode for this mount: the cold cascade on the
 * session's first queue open, immediate rendering on later opens. The mode is
 * captured once at mount so the settle that marks the session warm cannot flip
 * a live opening list mid-flight; the warm mark itself lands only after the
 * open morph has settled (or immediately when the list mounts settled).
 * @param isMorphing - Whether the cover↔queue morph is still in flight.
 * @param isOpen - Whether the queue is actually open (pre-mounted list stays cold until opened).
 * @returns Whether this mount should run the cold-open cascade.
 */
export const useQueueListCascade = (isMorphing: boolean, isOpen = true): boolean => {
  const ctx = useCtx()
  const markWarmed = useAction(markQueueListWarmed)
  const [isCascadeOpen] = useState(() => !ctx.get(isQueueListWarmedAtom))

  useEffect(() => {
    if (isMorphing || !isOpen) return

    markWarmed()
  }, [isMorphing, isOpen, markWarmed])

  return isCascadeOpen
}
