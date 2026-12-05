import { INDENTS, MIN_TOUCH_TARGET } from 'shared/ui/theme'

export const RESULTS_TRANSITION_DURATION_MS = 260

// Fixed starting heights keep the fold measurable without a layout pass: the
// title row's min height, the scope row (40 glass track + 4/8 row paddings),
// the category row (36 pill + 4/4 row paddings) and its gap to the content.
const CATEGORY_PILL_HEIGHT = 36
const TITLE_BLOCK_HEIGHT = MIN_TOUCH_TARGET
const SCOPE_TRACK_HEIGHT = 40
const SCOPE_BLOCK_HEIGHT = SCOPE_TRACK_HEIGHT + INDENTS.lowest + INDENTS.low
const CATEGORY_ROW_HEIGHT = CATEGORY_PILL_HEIGHT + 2 * INDENTS.lowest
const CATEGORY_ROW_MARGIN = INDENTS.medium
// The pills wait until the title has mostly folded, then rise into its place.
const CATEGORIES_REVEAL_START = 0.55
const CATEGORIES_RISE = INDENTS.low

interface TransitionStyles {
  categories: {
    height: number
    marginBottom: number
    opacity: number
    transform: [{ translateY: number }]
  }
  scope: { height: number; opacity: number }
  title: { height: number; opacity: number }
}

const clamp01 = (value: number) => {
  'worklet'
  return Math.min(1, Math.max(0, value))
}

/**
 * Maps a driver's progress (0 = collapsed pose, 1 = expanded pose) to the page
 * chrome geometry: the title and scope fold away first, then the category row
 * unfolds below the field with its gap to the content.
 * @param progress - Shared 0→1 morph progress.
 */
export const getResultsTransitionStyles = (progress: number): TransitionStyles => {
  'worklet'
  const fold = clamp01(progress)
  const reveal = clamp01((progress - CATEGORIES_REVEAL_START) / (1 - CATEGORIES_REVEAL_START))

  return {
    categories: {
      height: CATEGORY_ROW_HEIGHT * reveal,
      marginBottom: CATEGORY_ROW_MARGIN * reveal,
      opacity: reveal,
      transform: [{ translateY: (1 - reveal) * -CATEGORIES_RISE }],
    },
    scope: { height: SCOPE_BLOCK_HEIGHT * (1 - fold), opacity: 1 - fold },
    title: { height: TITLE_BLOCK_HEIGHT * (1 - fold), opacity: 1 - fold },
  }
}
