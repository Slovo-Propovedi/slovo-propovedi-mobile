import { useLayoutEffect, useState } from 'react'
import { useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { EXPAND_DURATION_MS } from './expandDurations'
import { queueMorphActiveSv } from './queueMorphActive'

/**
 * Drives the cover ↔ queue morph with ONE time-based progress (0 = cover,
 * 1 = list) and reports whether both views must stay mounted for the flight.
 *
 * The in-flight flag is derived during render, so the commit that flips
 * `showPlaylist` already carries both trees — an effect-only flag would swap
 * the views for one frame. The flag clears from the animation's completion on
 * the UI thread via `scheduleOnRN`, so the losing view unmounts at rest
 * (Issue #100 hygiene). A content remount while the queue is open starts
 * settled at the list side without replaying the morph.
 * @param showPlaylist - Whether the inline queue is the target mode.
 */
export const useMorphTransition = (showPlaylist: boolean) => {
  const progress = useSharedValue(showPlaylist ? 1 : 0)
  const reducedMotion = useReducedMotion()
  const [isMorphing, setIsMorphing] = useState(false)
  const [target, setTarget] = useState(showPlaylist)

  if (target !== showPlaylist) {
    setTarget(showPlaylist)
    setIsMorphing(true)
  }

  // Layout effect: the animation starts in the commit (before paint), so the
  // heavy mount of the incoming view cannot delay it by a frame and read as a
  // late jump at the start of the flight.
  useLayoutEffect(() => {
    if (!isMorphing) return

    progress.value = withTiming(
      showPlaylist ? 1 : 0,
      { duration: reducedMotion ? 0 : EXPAND_DURATION_MS },
      finished => {
        'worklet'
        if (finished) scheduleOnRN(setIsMorphing, false)
      },
    )
  }, [isMorphing, progress, reducedMotion, showPlaylist])

  // Mirrors the queue-morph ownership to the persistent cover so the two never
  // paint the cover at the same time; cleared when the morph lands or unmounts.
  useLayoutEffect(() => {
    queueMorphActiveSv.value = isMorphing

    return () => {
      queueMorphActiveSv.value = false
    }
  }, [isMorphing])

  return { isMorphing, progress }
}
