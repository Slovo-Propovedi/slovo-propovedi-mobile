// The last slice of the expand flight over which the dark edge fades and the
// full-window dim ramp in; the whole body of the flight stays free of them.
const FLIGHT_END_START = 0.85

/**
 * Opacity of a flight-end layer (readability edge fades and the page dim) at an
 * expand/collapse progress: 0 through the body of the flight, then linear to 1
 * over the final window `[FLIGHT_END_START, 1]`. Pure function of progress,
 * worklet-safe.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 */
export const getFlightEndOpacity = (progress: number): number => {
  'worklet'
  if (progress <= FLIGHT_END_START) return 0
  if (progress >= 1) return 1

  return (progress - FLIGHT_END_START) / (1 - FLIGHT_END_START)
}
