/** Short boundary swap between the blur glass and the SVG flight glass. */
export const GLASS_FLIGHT_CROSSFADE_MS = 30

/**
 * Opacity of the SVG flight glass for a flight mix in [0, 1]; the blur glass
 * uses the complement. Worklet-safe: read from animated opacity styles.
 * @param mix - Flight blend: 0 = settled blur glass, 1 = flight SVG glass.
 */
export const getGlassCrossfadeOpacity = (mix: number): number => {
  'worklet'
  return Math.min(Math.max(mix, 0), 1)
}
