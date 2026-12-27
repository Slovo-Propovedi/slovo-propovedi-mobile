/**
 * Opacity of the fullscreen content at an expand/collapse progress. The content
 * stays visible for the whole sheet flight and hides only at the collapsed
 * rest, where the sheet is gone and the mini pill owns the screen; the staged
 * expand windows own the per-element reveal order.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 */
export const getFullscreenContentOpacity = (progress: number): number => {
  'worklet'

  return progress > 0 ? 1 : 0
}
