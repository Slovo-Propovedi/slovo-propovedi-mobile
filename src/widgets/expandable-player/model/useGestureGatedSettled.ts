import { useCallback, useEffect, useRef, useState } from 'react'
import { useAnimatedReaction } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { expandGestureActiveSv } from './expandGestureActivity'

/**
 * Defers a React-committed settled flag while a drag owns the expand flight.
 * React resting styles must never change mid-gesture (the shadow-tree stomp
 * class); outside a drag the driver flag is returned in the SAME render, so the
 * landing commit already carries the destination geometry (pixel-neutral
 * settle — no stale start-pose frame between the driver settle and an effect).
 * @param settled - Latest settled flag from a morph driver.
 * @returns The settled flag safe for React resting styles to consume.
 */
export const useGestureGatedSettled = (settled: boolean): boolean => {
  const [heldValue, setHeldValue] = useState(settled)
  const [isHeld, setIsHeld] = useState(false)
  const latestRef = useRef(settled)

  useEffect(() => {
    latestRef.current = settled
  }, [settled])

  const hold = useCallback(() => {
    setHeldValue(latestRef.current)
    setIsHeld(true)
  }, [])

  const release = useCallback(() => {
    setIsHeld(false)
  }, [])

  useAnimatedReaction(
    () => expandGestureActiveSv.value,
    (active, previous) => {
      if (previous === null || previous === undefined || active === previous) return
      scheduleOnRN(active ? hold : release)
    },
    [hold, release],
  )

  return isHeld ? heldValue : settled
}
