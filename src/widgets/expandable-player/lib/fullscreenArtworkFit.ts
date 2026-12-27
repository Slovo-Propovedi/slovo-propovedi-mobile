import { INDENTS, MIN_TOUCH_TARGET } from 'shared/ui/theme'
import { headerControlTop } from '../ui/FullscreenContent/expandedControlsStyles'

// Desktop-web cap for the fullscreen artwork square.
export const FULLSCREEN_ARTWORK_MAX_WIDTH = 480

// Side ratio of the artwork square within the fullscreen content width.
export const FULLSCREEN_ARTWORK_WIDTH_RATIO = 0.62

// Vertical clearance between the fitted artwork band and the title row below it.
export const FULLSCREEN_ARTWORK_BOTTOM_CLEARANCE = INDENTS.medium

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

/** Vertical band and fitted square of the fullscreen artwork. */
export interface FullscreenArtworkFit {
  bandHeight: number
  bandTop: number
  centerY: number
  size: number
  top: number
}

/**
 * Fits the centered fullscreen artwork inside the band between the header
 * zone and the title clearance: the square is capped by the band height (not
 * only the width ratio), so a short landscape window no longer spills under
 * the grabber mark or onto the title row, and it is centred in that band.
 * Worklet-safe.
 * @param input - Fit inputs.
 * @param input.insetsTop - Top safe-area inset of the sheet.
 * @param input.middleAreaHeight - Height of the fullscreen middle area.
 * @param input.width - Content width available to the square.
 */
export const getFullscreenArtworkFit = ({
  insetsTop,
  middleAreaHeight,
  width,
}: {
  insetsTop: number
  middleAreaHeight: number
  width: number
}): FullscreenArtworkFit => {
  'worklet'
  const bandTop = getFullscreenArtworkTopInset(insetsTop)
  const bandHeight = Math.max(0, middleAreaHeight - bandTop - FULLSCREEN_ARTWORK_BOTTOM_CLEARANCE)
  const size = getFullscreenArtworkSize(width, bandHeight)

  return {
    bandHeight,
    bandTop,
    centerY: bandTop + bandHeight / 2,
    size,
    top: bandTop + (bandHeight - size) / 2,
  }
}
