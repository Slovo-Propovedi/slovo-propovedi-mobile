import { useEffect, useRef, useState } from 'react'
import { useFrameCallback } from 'react-native-reanimated'
import { createAtomMorphClock } from './atomMorphClock'

/**
 * Drives a local 0→1 morph from a boolean pose. The clock is created once per
 * surface and every pose flip starts it toward the new target, so an
 * interruption mid-flight (rapid focus/blur) simply reverses instead of leaving
 * the progress stuck between poses.
 * @param isExpanded - Whether the driven pose is the expanded one.
 * @param durationMs - Morph duration in milliseconds.
 * @param onSettled - Receives the target pose when a transition lands; must be a
 * stable callback (a state setter), because the clock captures it on mount.
 * @returns The shared 0→1 progress value the animated styles read.
 */
export const useMorphClock = (
  isExpanded: boolean,
  durationMs: number,
  onSettled?: (isTarget: boolean) => void,
) => {
  const [clock] = useState(() => {
    const created = createAtomMorphClock({
      durationMs,
      onSettled: isTarget => onSettled?.(isTarget),
    })
    created.snapTo(isExpanded ? 1 : 0)

    return created
  })
  const frameCallback = useFrameCallback(clock.frameStep, false)
  const previousExpandedRef = useRef(isExpanded)

  useEffect(() => clock.attachFrameHost(frameCallback), [clock, frameCallback])

  useEffect(() => {
    if (previousExpandedRef.current === isExpanded) return

    previousExpandedRef.current = isExpanded
    clock.start(isExpanded ? 1 : 0)
  }, [clock, isExpanded])

  return clock.progress
}
