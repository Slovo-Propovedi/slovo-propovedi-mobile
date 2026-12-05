// Fullscreen content flows in while the sheet grows: fully opaque once the
// expand passes this progress, so the growing clip reveals real content instead
// of an empty rectangle. Symmetric on collapse — the content fades out over the
// last third while the shrinking clip hides it.
const FULLSCREEN_CONTENT_REVEAL_END = 0.35

/**
 * Opacity of the fullscreen content at an expand/collapse progress.
 * Worklet-safe: used directly by the content's animated style.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 */
export const getFullscreenContentOpacity = (progress: number): number => {
  'worklet'
  if (progress <= 0) return 0
  if (progress >= FULLSCREEN_CONTENT_REVEAL_END) return 1

  return progress / FULLSCREEN_CONTENT_REVEAL_END
}
