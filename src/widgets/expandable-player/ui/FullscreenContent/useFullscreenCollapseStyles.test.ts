import { FONT_SIZES, INDENTS, MIN_TOUCH_TARGET } from 'shared/ui/theme'
import { PLAYER_ROWS_GAP } from './expandedControlsStyles'
import { BOTTOM_CONTROLS_CONTENT_HEIGHT } from './useFullscreenCollapseStyles'

// The mirror must use the gap actually applied between the rows, not a stale copy.
const TRACK_INFO_CONTENT_HEIGHT = FONT_SIZES.xxl * 1.2 * 2 + 2
const PROGRESS_ROW_CONTENT_HEIGHT = 20
const CONTROLS_AREA_CONTENT_HEIGHT = MIN_TOUCH_TARGET + PLAYER_ROWS_GAP + MIN_TOUCH_TARGET

describe('collapse-height mirror', () => {
  test('models the inter-row gap with the applied rows gap', () => {
    expect(BOTTOM_CONTROLS_CONTENT_HEIGHT).toBe(
      TRACK_INFO_CONTENT_HEIGHT +
        INDENTS.high +
        PROGRESS_ROW_CONTENT_HEIGHT +
        INDENTS.high +
        CONTROLS_AREA_CONTENT_HEIGHT,
    )
  })
})
