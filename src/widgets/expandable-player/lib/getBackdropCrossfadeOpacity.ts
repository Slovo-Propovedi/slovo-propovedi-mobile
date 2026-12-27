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
 * Opacity of the flight backdrop combining the expand crossfade with the glass
 * handover. The backdrop must never vanish while the flight surface is still the
 * active glass (a bare translucent-white capsule reads as a white flash on
 * collapse): while the expanded settle mirror still holds (collapse flight and
 * its settle lag) it stays at 1; once it releases at progress 0 it fades out in
 * step with the blur glass crossfading in (its complement), and it releases to
 * 0 only at true collapsed rest. Expanding keeps the progressive progress fade
 * (the pre-committed resting layout never holds the backdrop early).
 * Worklet-safe.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param glassFlightMix - Crossfade mix of the glass state machine (0 blur, 1 flight surface).
 * @param holdsBackdrop - Expanded settle mirror holds the blurhash (collapse flight/lag).
 * @param gestureActive - Whether a drag currently owns the flight.
 */
export const getFlightBackdropOpacity = (
  progress: number,
  glassFlightMix: number,
  holdsBackdrop: boolean,
  gestureActive: boolean,
): number => {
  'worklet'
  if (holdsBackdrop) return 1
  if (gestureActive || progress > 0) return getBackdropCrossfadeOpacity(progress)

  return getGlassCrossfadeOpacity(glassFlightMix)
}
