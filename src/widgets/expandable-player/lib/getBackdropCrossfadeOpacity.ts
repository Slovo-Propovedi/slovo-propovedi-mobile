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
 * Opacity of the flight backdrop across the whole flight: `clamp01(progress)`
 * in every state — textured in flight (fading with progress in both directions),
 * hidden at the collapsed rest (0), full at the expanded settled rest (1). No
 * endpoint branch: the blur-glass handover is carried by the flight-glass tint
 * opacity and the pre-committed resting layout, never by the backdrop, so the
 * exact-zero settle cannot flash the blurhash back on.
 * Worklet-safe.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 */
export const getFlightBackdropOpacity = (progress: number): number => {
  'worklet'
  return getBackdropCrossfadeOpacity(progress)
}
