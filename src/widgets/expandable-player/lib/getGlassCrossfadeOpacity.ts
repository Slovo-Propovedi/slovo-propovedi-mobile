/**
 * Boundary crossfade between the blur glass and the SVG flight glass. ~100 ms
 * is ~6 frames at 60 fps: long enough that the blur-texture → SVG-fill swap
 * reads as a melt instead of a skipped frame, short enough that the resting
 * layout overlap stays within the flight's first third (start-pose parity).
 */
export const GLASS_FLIGHT_CROSSFADE_MS = 100

/**
 * Opacity of the SVG flight glass for a flight mix in [0, 1]; the blur glass
 * uses the complement. Worklet-safe: read from animated opacity styles.
 * @param mix - Flight blend: 0 = settled blur glass, 1 = flight SVG glass.
 */
export const getGlassCrossfadeOpacity = (mix: number): number => {
  'worklet'
  return Math.min(Math.max(mix, 0), 1)
}
