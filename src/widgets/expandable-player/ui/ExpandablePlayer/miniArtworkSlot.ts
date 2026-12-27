import {
  MINI_ARTWORK_SIZE,
  MINI_CONTENT_SIDE_INSET,
  MINI_WIDE_ARTWORK_SIZE,
  MINI_WIDE_CONTROL_GAP,
} from './miniStyles'
import {
  MINI_WIDE_ACTION_BOX_SIZE,
  MINI_WIDE_TRACK_INFO_INSET,
  MINI_WIDE_TRANSPORT_WIDTH,
} from './miniWideStyles'

/**
 * Side of the mini-pill artwork square for the active layout.
 * @param isWideLayout - Whether the wide pill layout applies.
 */
export const getMiniArtworkSize = (isWideLayout: boolean): number => {
  'worklet'

  return isWideLayout ? MINI_WIDE_ARTWORK_SIZE : MINI_ARTWORK_SIZE
}

/**
 * Horizontal centre of the mini-pill artwork inside the pill (from its left
 * edge): the compact row keeps the relaxed side inset; the wide toolbar sums
 * the toolbar boxes before the track-info block. Sourced from the exported
 * layout constants so the persistent cover cannot drift from the pill.
 * @param isWideLayout - Whether the wide pill layout applies.
 */
export const getMiniArtworkCenterXOffset = (isWideLayout: boolean): number => {
  'worklet'

  return isWideLayout
    ? MINI_CONTENT_SIDE_INSET +
        MINI_WIDE_ACTION_BOX_SIZE +
        MINI_WIDE_CONTROL_GAP +
        MINI_WIDE_TRANSPORT_WIDTH +
        MINI_WIDE_CONTROL_GAP +
        MINI_WIDE_ACTION_BOX_SIZE +
        MINI_WIDE_CONTROL_GAP +
        MINI_WIDE_TRACK_INFO_INSET +
        MINI_WIDE_ARTWORK_SIZE / 2
    : MINI_CONTENT_SIDE_INSET + MINI_ARTWORK_SIZE / 2
}
