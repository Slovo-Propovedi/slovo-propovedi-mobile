import { WIDE_LAYOUT_MIN_SHORTEST_SIDE, WIDE_LAYOUT_MIN_WIDTH } from '../bottomBarLayout'

/**
 * The single wide-layout rule: tablet-class in BOTH dimensions. Worklet-safe so
 * the animated pill geometry can self-derive the layout from its window shared
 * values inside the worklet, reacting on the first frame after a flip instead of
 * waiting for a React re-render. `useIsWideLayout` calls it with the window
 * dimensions, so the hook and the worklets can never drift apart (the height
 * channel is the viewport height on every platform, never the raw display
 * `screen` height, which web can report shorter than the viewport).
 * @param width - Window width.
 * @param height - Window (viewport) height.
 * @param forceWide - Platform forces the wide layout regardless of the window
 * size (Android TV). Passed explicitly instead of calling the predicate here:
 * this function is a worklet, so it cannot call the JS-side `isTVPlatform`.
 */
export const getIsWideLayoutSync = (width: number, height: number, forceWide = false): boolean => {
  'worklet'

  if (forceWide) return true

  return (
    Math.min(width, height) >= WIDE_LAYOUT_MIN_SHORTEST_SIDE &&
    Math.max(width, height) >= WIDE_LAYOUT_MIN_WIDTH
  )
}
