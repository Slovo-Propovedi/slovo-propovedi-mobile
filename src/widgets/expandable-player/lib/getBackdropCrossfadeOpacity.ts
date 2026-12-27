import { getGlassCrossfadeOpacity } from './getGlassCrossfadeOpacity'

/**
 * Opacity of the fullscreen backdrop layer (BlurHash artwork + scrim) across
 * the whole sheet flight: 0 at the collapsed rest, 1 at fullscreen, linear in
 * between — the blurhash crossfades over the translucent pill-glass base with
 * no threshold jump. Worklet-safe.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 */
export const getBackdropCrossfadeOpacity = (progress: number): number => {
  'worklet'
  return Math.min(Math.max(progress, 0), 1)
}

/**
 * Opacity of the flight backdrop across the whole flight: it follows
 * `clamp01(progress)` SYMMETRICALLY — fading in with progress while expanding
 * and fading out with progress while collapsing, so the collapse mirrors the
 * expand timeline in reverse. Near the collapsed end the translucent flight
 * glass tint stays visible underneath (the forming pill look). Once the sheet
 * sits at the collapsed endpoint after release, the backdrop hands over with
 * the blur glass crossfade mix (`getGlassCrossfadeOpacity`).
 * Worklet-safe.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param glassFlightMix - Crossfade mix of the glass state machine (0 blur, 1 flight surface).
 * @param gestureActive - Whether a drag currently owns the flight.
 */
export const getFlightBackdropOpacity = (
  progress: number,
  glassFlightMix: number,
  gestureActive: boolean,
): number => {
  'worklet'
  if (gestureActive || progress > 0) return getBackdropCrossfadeOpacity(progress)

  return getGlassCrossfadeOpacity(glassFlightMix)
}
