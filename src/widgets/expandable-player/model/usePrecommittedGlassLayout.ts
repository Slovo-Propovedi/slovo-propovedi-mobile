import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { type SharedValue, useAnimatedReaction } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'

/**
 * Committed resting layout of the blur glass, pre-committed to its destination
 * while the blur is invisible (flight glass fully opaque) or the sheet already
 * sits at a rest endpoint. The blur glass is crossfaded in right when the
 * settle reaches rest, so its static resting layout must already match; doing
 * the pre-commit in this small local state keeps the heavy player tree out of
 * the handover path (the settled-state commit can lag by a full render).
 * @param expanded - Live expand atom (the flight destination).
 * @param settledExpanded - Settled expand state (start pose while in flight).
 * @param progress - Expand/collapse progress shared value.
 * @param glassFlightMix - Glass state machine crossfade mix (0 blur, 1 flight surface).
 */
export const usePrecommittedGlassLayout = (
  expanded: boolean,
  settledExpanded: boolean,
  progress: SharedValue<number>,
  glassFlightMix: SharedValue<number>,
): boolean => {
  const [layoutExpanded, setLayoutExpanded] = useState(settledExpanded)
  const blurHiddenRef = useRef(false)

  const precommitLayout = useCallback((target: boolean) => {
    setLayoutExpanded(target)
  }, [])

  // While the flight glass fully hides the blur, the resting layout is
  // invisible: pre-commit the live destination atom.
  const handleBlurVisibility = useCallback(
    (hidden: boolean, destinationExpanded: boolean) => {
      blurHiddenRef.current = hidden
      if (!hidden) return
      precommitLayout(destinationExpanded)
    },
    [precommitLayout],
  )
  useAnimatedReaction(
    () => glassFlightMix.value >= 1,
    (hidden, previous) => {
      if (hidden === previous) return
      scheduleOnRN(handleBlurVisibility, hidden, expanded)
    },
    [expanded, handleBlurVisibility],
  )

  // A sheet already sitting at a rest endpoint has that rest geometry: commit
  // its resting glass layout even before the settled flag flips.
  useAnimatedReaction(
    () => (progress.value === 0 ? false : progress.value === 1 ? true : null),
    (target, previous) => {
      if (target === null || target === previous) return
      scheduleOnRN(precommitLayout, target)
    },
    [precommitLayout],
  )

  // The destination atom can flip while the blur is already hidden (drag
  // release): pre-commit in the same commit without waiting for the settle.
  useLayoutEffect(() => {
    if (!blurHiddenRef.current) return
    // eslint-disable-next-line react-hooks-extra/no-direct-set-state-in-use-effect -- pre-commit the glass layout atomically while the blur is hidden
    setLayoutExpanded(expanded)
  }, [expanded])

  // Fallback: the settled state still owns the resting layout at the end of
  // every flight, including foreground snaps that never show the flight glass.
  useLayoutEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect, react-hooks-extra/no-direct-set-state-in-use-effect -- resting glass layout must follow the settled state at flight end
    setLayoutExpanded(settledExpanded)
  }, [settledExpanded])

  return layoutExpanded
}
