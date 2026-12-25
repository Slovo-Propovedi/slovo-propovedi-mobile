// The fullscreen sheet is binary: fully opaque for the whole expand/collapse
// gesture and invisible only at the exact collapsed rest. The mini pill stays
// mounted underneath in every state, so the sheet hides on the UI-thread
// progress alone — no JS commit stands between the end of a collapse and the
// real mini content.
/**
 * Opacity of the fullscreen container sheet at an expand/collapse progress.
 * The sheet stays solid for the whole gesture (the expand tap frame included)
 * and hides only at the exact collapsed rest, revealing the always-mounted pill
 * underneath.
 * Worklet-safe: used directly by the container's animated style.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 */
export const getContainerOpacity = (progress: number): number => {
  'worklet'

  return progress > 0 ? 1 : 0
}

/**
 * Opacity of the mini pill mounted underneath the sheet.
 * The sheet is opaque for the whole gesture, so the pill needs no fade of its
 * own: it waits at full opacity and is revealed the instant the sheet hides at
 * the collapsed rest.
 * @param _progress - Expand/collapse progress; the pill stays opaque at every value.
 */
export const getMiniPlayerOpacity = (_progress: number): number => {
  'worklet'

  return 1
}
