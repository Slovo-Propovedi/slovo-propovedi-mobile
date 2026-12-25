import { FONT_SIZES } from 'shared/ui/theme'

// RN's default text line height, ~1.2× the font size. The middle-area seed and
// the persistent title block both derive text-block heights from this model, so
// the flight end pose matches the TrackInfoRow slot exactly.
export const TRACK_TEXT_LINE_HEIGHT_RATIO = 1.2
export const TRACK_TEXT_LINE_GAP = 2
export const MINI_TRACK_FONT_SIZE = FONT_SIZES.lg
export const FULLSCREEN_TRACK_FONT_SIZE = FONT_SIZES.xxl

/**
 * Natural two-line height of one PlayerTrackText block (title + subtitle).
 * Worklet-safe.
 * @param fontSize - Equal line size of the block.
 * @param fontScale - OS font scale.
 */
export const getTrackTextHeight = (fontSize: number, fontScale: number): number => {
  'worklet'

  return fontSize * TRACK_TEXT_LINE_HEIGHT_RATIO * fontScale * 2 + TRACK_TEXT_LINE_GAP
}
