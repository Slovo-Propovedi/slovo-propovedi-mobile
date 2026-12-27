import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import {
  type SharedValue,
  useAnimatedReaction,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { COLLAPSE_DURATION_MS, EXPAND_DURATION_MS } from './expandDurations'
import { expandGestureActiveSv, progressRestTargetSv } from './expandGestureActivity'

/**
 * Animates the expand progress shared value. On first mount assigns directly
 * (no withTiming) to force the shared value onto the UI thread and re-trigger
 * dependent worklets; subsequent expanded changes animate with the matching
 * duration, unless a gesture already carried progress to the target rest — then
 * the settled state flips synchronously with no timing round-trip.
 *
 * `settledExpanded` is the state the progress last landed on, so it lags the
 * `expanded` prop until the 300/250 ms timing completes (see the `settled` flag
 * of `useAtomMorphDriver(oneLineBarMorphDriver)` for the same contract on the bar). The
 * React resting geometry must be restated for the SETTLED state: committing the
 * destination on the flip paints the container/pill at the target a frame before
 * Reanimated asserts the start-of-morph value, then snaps them back — the native
 * collapse/expand flash.
 *
 * `settledExpandedSv` mirrors the settled state on the UI thread (written at
 * the settle commit and pre-paint on every React commit) so UI-thread consumers
 * (the glass flight state machine) never read a captured React prop.
 * @param expanded Whether the player is currently expanded.
 * @param progress The shared progress value to animate.
 */
export const useProgressAnimation = (expanded: boolean, progress: SharedValue<number>) => {
  const isFirstRunRef = useRef(true)
  const [settledExpanded, setSettledExpanded] = useState(expanded)
  const settledExpandedSv = useSharedValue(expanded)

  const commitSettled = useCallback(
    (nextExpanded: boolean) => {
      // A settle callback can reach JS after a new drag already took over the
      // flight: leave the resting geometry on the drag's start pose. The
      // reconciliation reaction below commits the new rest once the gesture ends.
      if (expandGestureActiveSv.value) return
      // eslint-disable-next-line react-hooks/immutability -- Reanimated shared value: settle commit mirror for UI-thread consumers
      settledExpandedSv.value = nextExpanded
      setSettledExpanded(nextExpanded)
    },
    [settledExpandedSv],
  )

  // Pre-paint mirror of every React commit of the settled state (initial mount
  // included), so the UI thread never observes a stale captured prop.
  useLayoutEffect(() => {
    // eslint-disable-next-line react-hooks/immutability -- Reanimated shared value: pre-paint settled-state mirror
    settledExpandedSv.value = settledExpanded
  }, [settledExpanded, settledExpandedSv])

  // Reconcile the settled state when a drag ends on a rest end that did not
  // flip the expanded atom (for example a slow drag cancelled back to the pill),
  // or when a skipped settle callback was queued behind a new drag.
  useAnimatedReaction(
    () => ({ active: expandGestureActiveSv.value, value: progress.value }),
    (current, previous) => {
      if (!previous || current.active) return
      if (current.value === previous.value && current.active === previous.active) return

      if (current.value === 1) {
        // eslint-disable-next-line react-hooks/immutability -- Reanimated shared value: UI-thread settle mirror
        settledExpandedSv.value = true

        progressRestTargetSv.value = 1
        scheduleOnRN(commitSettled, true)
      } else if (current.value === 0) {
        settledExpandedSv.value = false

        progressRestTargetSv.value = 0
        scheduleOnRN(commitSettled, false)
      }
    },
    [commitSettled, settledExpandedSv],
  )

  // eslint-disable-next-line react-hooks/immutability -- Reanimated shared value: intentional .value mutation in effect (withTiming assignment below)
  useLayoutEffect(() => {
    if (isFirstRunRef.current) {
      isFirstRunRef.current = false
      // eslint-disable-next-line react-hooks/immutability -- Reanimated shared value: intentional .value mutation in effect (first-run direct assignment)
      progress.value = expanded ? 1 : 0
      return
    }
    const target = expanded ? 1 : 0
    // A gesture may have driven the sheet to rest before the atom flipped
    // (quick swipe-up/down). The JS read of `progress.value` can lag the
    // UI-thread settle, so the reached-rest marker proves the flight already
    // landed; settle on the spot instead of starting a timing for a value it
    // already holds. Consume the marker so no later flip reuses it.
    const reachedRest = progressRestTargetSv.value

    if (reachedRest !== -1) progressRestTargetSv.value = -1
    if (progress.value === target || reachedRest === target) {
      scheduleOnRN(commitSettled, expanded)
      return
    }
    progress.value = withTiming(
      target,
      { duration: expanded ? EXPAND_DURATION_MS : COLLAPSE_DURATION_MS },
      finished => {
        // An interrupted animation hands over to the replacement, which owns
        // the settle commit.
        if (!finished) return
        // Normalize the completed flight to its exact resting target so no
        // residual animated value survives a collapse: every derived flight
        // value is a pure function of progress, and the next expand starts
        // deterministically from rest.
        progress.value = target
        scheduleOnRN(commitSettled, expanded)
      },
    )
  }, [commitSettled, expanded, progress])

  // A foreground snap cancels the timing and leaves progress at rest. It obeys
  // the same gesture-ownership guard as every other settle commit.
  const settleOnSnap = useCallback(() => commitSettled(expanded), [commitSettled, expanded])

  return { settledExpanded, settledExpandedSv, settleOnSnap }
}
