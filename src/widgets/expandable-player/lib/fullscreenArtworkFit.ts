import { INDENTS, MIN_TOUCH_TARGET } from 'shared/ui/theme'
import { headerControlTop } from '../ui/FullscreenContent/expandedControlsStyles'

// Desktop-web cap for the fullscreen artwork square.
export const FULLSCREEN_ARTWORK_MAX_WIDTH = 480

// Side ratio of the artwork square within the fullscreen content width.
export const FULLSCREEN_ARTWORK_WIDTH_RATIO = 0.62

// Vertical clearance between the fitted artwork band and the title row below it.
export const FULLSCREEN_ARTWORK_BOTTOM_CLEARANCE = INDENTS.medium

// Below this meaningful band height the top-centred square would be tiny, so
// the artwork switches to the side-by-side layout (left of the titles).
export const SIDE_ARTWORK_MIN_BAND = 80

// Cap of the side-by-side artwork square (keeps it clear of the progress row).
export const SIDE_ARTWORK_MAX_SIZE = 96

// Gap between the side artwork and the shifted title block.
export const SIDE_ARTWORK_TITLE_GAP = INDENTS.medium

export type FullscreenArtworkLayout = 'side' | 'top'

/**
 * Side of the centered fullscreen artwork square for a content width: the
 * shared ratio capped at the desktop width. The available band height
 * (`maxHeight`) caps it too, so a short landscape window keeps the square
 * inside its slot instead of spilling over the title and controls.
 * Worklet-safe.
 * @param width - Content width available to the square.
 * @param maxHeight - Band height the square must fit into; defaults to the desktop cap.
 */
export const getFullscreenArtworkSize = (
  width: number,
  maxHeight: number = FULLSCREEN_ARTWORK_MAX_WIDTH,
) => {
  'worklet'

  return Math.min(width * FULLSCREEN_ARTWORK_WIDTH_RATIO, FULLSCREEN_ARTWORK_MAX_WIDTH, maxHeight)
}

/**
 * Top inset of the artwork band: the fullscreen header band (safe-area top
 * inset + the header controls' top anchor `headerControlTop` + one touch
 * target), the same height the staged-collapse thresholds reserve for the
 * header. Keeps the artwork clear of the top grabber mark and header controls.
 * Worklet-safe.
 * @param insetsTop - Top safe-area inset of the sheet.
 */
export const getFullscreenArtworkTopInset = (insetsTop: number): number => {
  'worklet'
  return headerControlTop(insetsTop) + MIN_TOUCH_TARGET
}
