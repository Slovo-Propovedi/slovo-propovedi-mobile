/**
 * Opacity of the fullscreen container sheet at an expand/collapse progress.
 * The sheet stays solid for the whole gesture (the expand tap frame included)
 * and hides only at the exact collapsed rest, revealing the always-mounted pill
 * content underneath. The container's own glass is the single pill substrate.
 * Worklet-safe: used directly by the container's animated style.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 */
export const getContainerOpacity = (progress: number): number => {
  'worklet'

  return progress > 0 ? 1 : 0
}
