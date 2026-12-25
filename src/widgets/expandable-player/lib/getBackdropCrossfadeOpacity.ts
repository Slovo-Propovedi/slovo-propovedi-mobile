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
