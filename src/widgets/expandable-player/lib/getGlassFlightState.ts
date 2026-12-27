/**
 * Which glass representation is active for the current flight state. Only a
 * settled rest (progress exactly at its endpoint AND the settled SV AND the
 * committed resting-layout mirror agreeing with it) shows the hardware-blur
 * glass; any drag, interior progress, lagging settle commit or lagging resting
 * layout commit keeps the flight glass surface so the silhouette never waits on
 * the shadow-tree layout.
 * Worklet-safe: used by the glass crossfade reaction.
 * @param progress - Expand/collapse progress (0 = pill, 1 = fullscreen).
 * @param gestureActive - Whether a drag currently owns the flight.
 * @param settledExpanded - UI-thread settled-expand mirror (`settledExpandedSv`), never a captured React prop.
 * @param restCommittedExpanded - UI-thread mirror of the resting layout currently committed in the shadow tree.
 */
export const getGlassFlightState = (
  progress: number,
  gestureActive: boolean,
  settledExpanded: boolean,
  restCommittedExpanded: boolean,
): 'flight' | 'rest' => {
  'worklet'
  if (gestureActive) return 'flight'
  // The blur layer's layout is a static committed snapshot: it must not take
  // over until that snapshot is the settled target (otherwise the expanded
  // fullscreen blur paints over the collapsed sheet during the settle gap).
  if (restCommittedExpanded !== settledExpanded) return 'flight'

  const atCollapsedRest = progress === 0 && !settledExpanded
  const atExpandedRest = progress === 1 && settledExpanded

  return atCollapsedRest || atExpandedRest ? 'rest' : 'flight'
}
