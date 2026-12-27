/**
 * Boundary crossfade between the blur glass and the flight glass surface. ~100 ms
 * is ~6 frames at 60 fps: long enough that the blur-texture → flight-surface swap
 * reads as a melt instead of a skipped frame, short enough that the resting
 * layout overlap stays within the flight's first third (start-pose parity).
 */
export const GLASS_FLIGHT_CROSSFADE_MS = 100

/**
 * Opacity of the flight glass surface for a flight mix in [0, 1]; the blur glass
 * uses the complement. Worklet-safe: read from animated opacity styles.
 * @param mix - Flight blend: 0 = settled blur glass, 1 = flight glass surface.
 */
export const getGlassCrossfadeOpacity = (mix: number): number => {
  'worklet'
  return Math.min(Math.max(mix, 0), 1)
}
