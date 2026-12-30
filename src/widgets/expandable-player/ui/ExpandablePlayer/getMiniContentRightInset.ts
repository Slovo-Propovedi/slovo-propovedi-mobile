import { MINI_CONTENT_SIDE_INSET, MINI_EXPANDED_TRANSPORT_RIGHT_INSET } from './miniStyles'

/**
 * Right inset of the compact pill's content (title clip and transport slot) as
 * the bar folds into the one-line row. ONE continuous source over the bar-morph
 * axis: interpolating it with the pill geometry keeps the content in lockstep
 * with the glass substrate instead of snapping mid-morph.
 * Worklet-safe: called from the title/transport flight worklets.
 * @param barProgress - 0 = expanded pill, 1 = collapsed one-line row.
 */
export const getMiniContentRightInset = (barProgress: number): number => {
  'worklet'
  const progress = Math.min(Math.max(barProgress, 0), 1)

  return (
    MINI_EXPANDED_TRANSPORT_RIGHT_INSET +
    (MINI_CONTENT_SIDE_INSET - MINI_EXPANDED_TRANSPORT_RIGHT_INSET) * progress
  )
}
