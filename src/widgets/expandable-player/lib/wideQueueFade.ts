import { INDENTS, MIN_TOUCH_TARGET } from 'shared/ui/theme'
import { PLAYER_ROWS_GAP } from '../ui/FullscreenContent/expandedControlsStyles'

/** Visible height of the vertical queue fade band above the transport row, in dp. */
export const WIDE_QUEUE_FADE_HEIGHT = 32
// Height of the actions row below the transport: shared with the bottom controls
// sizing so the fade end cannot drift from the real transport-row bottom.
export const PLAYER_ACTIONS_ROW_HEIGHT = MIN_TOUCH_TARGET

/**
 * Inset from the panel bottom to the transport row bottom: chrome bottom padding
 * plus the actions row and the row gap beneath the transport. Worklet-safe.
 * @param bottomPadding - Applied bottom chrome padding of the controls block.
 */
export const getWideQueueFadeEndInset = (bottomPadding: number): number => {
  'worklet'

  return bottomPadding + PLAYER_ACTIONS_ROW_HEIGHT + PLAYER_ROWS_GAP
}

/**
 * Inset from the panel bottom where the fade band starts (opaque boundary). Worklet-safe.
 * @param bottomPadding - Applied bottom chrome padding of the controls block.
 */
export const getWideQueueFadeTopInset = (bottomPadding: number): number => {
  'worklet'

  return getWideQueueFadeEndInset(bottomPadding) + WIDE_QUEUE_FADE_HEIGHT
}

/**
 * Wide list bottom air: lets the last row scroll fully above the fade band. Worklet-safe.
 * @param bottomPadding - Applied bottom chrome padding of the controls block.
 */
export const getWideQueueListBottomPadding = (bottomPadding: number): number => {
  'worklet'

  return getWideQueueFadeTopInset(bottomPadding) + INDENTS.medium
}

/**
 * Wide history list bottom air (inverted list: applied as `paddingTop`): keeps
 * the newest row above the fade band with a tighter margin than the queue. Worklet-safe.
 * @param bottomPadding - Applied bottom chrome padding of the controls block.
 */
export const getWideHistoryListBottomPadding = (bottomPadding: number): number => {
  'worklet'

  return getWideQueueFadeTopInset(bottomPadding) + INDENTS.low
}
