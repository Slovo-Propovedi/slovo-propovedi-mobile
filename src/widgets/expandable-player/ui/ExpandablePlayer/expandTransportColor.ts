import { isFlightActive } from '../../lib/expandStages'

/**
 * Colour mix progress of the persistent transport icons: 0 = theme text colour
 * at the collapsed pill rest, 1 = fullscreen white anywhere in the flight. All
 * three transport buttons share this driver, so compact prev/next that fade in
 * late are already white on their first visible frame and only the pill rest
 * reads the dark tint. Worklet-safe.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 */
export const getTransportIconColorProgress = (progress: number): number => {
  'worklet'
  return isFlightActive(progress) ? 1 : 0
}
