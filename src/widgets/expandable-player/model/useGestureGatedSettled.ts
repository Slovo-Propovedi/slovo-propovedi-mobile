import { useCallback, useEffect, useRef, useState } from 'react'
import { useAnimatedReaction } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { expandGestureActiveSv } from './expandGestureActivity'

/**
 * Defers a React-committed settled flag while a drag owns the expand flight.
 * React resting styles must never change mid-gesture (the shadow-tree stomp
 * class); the latest driver value is committed as soon as the gesture ends.
 * @param settled - Latest settled flag from a morph driver.
 * @returns The settled flag safe for React resting styles to consume.
 */
export const useGestureGatedSettled = (settled: boolean): boolean => {
  const [committed, setCommitted] = useState(settled)
  const latestRef = useRef(settled)

  const flush = useCallback(() => {
    if (expandGestureActiveSv.value) return
    setCommitted(latestRef.current)
  }, [])

  useEffect(() => {
    latestRef.current = settled
    if (expandGestureActiveSv.value) return
    // Synchronizing the latest driver value outside a held drag is the whole
    // contract here; a held drag defers this commit until its finalize.
    // eslint-disable-next-line react-hooks/set-state-in-effect, react-hooks-extra/no-direct-set-state-in-use-effect -- committed resting state must follow the settled driver flag when no drag owns the flight
    setCommitted(settled)
  }, [settled])

  useAnimatedReaction(
    () => expandGestureActiveSv.value,
    (active, previous) => {
      if (active || !previous) return
      scheduleOnRN(flush)
    },
    [flush],
  )

  return committed
}
