import { type SharedValue, withTiming } from 'react-native-reanimated'
import { SEARCH_PILL_SETTLE_CONFIG } from './searchPillStretch'

interface CollapseSearchPillParams {
  /** Frozen content translation mirror, settled back to rest. */
  contentPull: SharedValue<number>
  isRevealed: SharedValue<boolean>
  /** Rendered pill height mirror, snapped shut. */
  revealHeight: SharedValue<number>
}

/**
 * The single collapse path for the search pill. The field itself disappears at
 * once — its rendered height snaps to zero instead of shrinking with a timing —
 * while the frozen hero and rows settle back to rest with the short timing, so
 * the page returns smoothly without keeping the field visible for a frame.
 * @param params - Pill shared state written by the collapse.
 * @param params.contentPull - Frozen content translation, settled to rest.
 * @param params.isRevealed - Whether the pill reveal is committed.
 * @param params.revealHeight - Rendered pill height, snapped to zero.
 */
export const collapseSearchPill = ({
  contentPull,
  isRevealed,
  revealHeight,
}: CollapseSearchPillParams): void => {
  'worklet'
  isRevealed.value = false
  revealHeight.value = 0
  contentPull.value = withTiming(0, SEARCH_PILL_SETTLE_CONFIG)
}
