import { type SharedValue } from 'react-native-reanimated'
import { useBarBottomPadding, useIsWideLayout } from 'shared/ui/layout'
import { FONT_SIZES, INDENTS, MIN_TOUCH_TARGET, PLAYER_SIZES } from 'shared/ui/theme'
import { getFullscreenArtworkTopInset } from '../../lib/fullscreenArtworkFit'
import { getFullscreenArtworkFit } from '../../lib/fullscreenArtworkLayout'
import { getCollapseHideThresholds } from '../../lib/getCollapseHideThresholds'
import {
  FULLSCREEN_TRACK_FONT_SIZE,
  TRACK_TEXT_LINE_GAP,
  TRACK_TEXT_LINE_HEIGHT_RATIO,
} from '../../lib/trackTextMetrics'
import { PLAYER_ACTIONS_ROW_HEIGHT } from '../../lib/wideQueueFade'
import { useCollapseHideStyles } from '../../model/useOpacityStyles'
import { usePlayerViewport } from '../../model/usePlayerViewport'
import { PLAYER_ROWS_GAP } from './expandedControlsStyles'

// Track info row: two equal xxl lines (title + subtitle) with PlayerTrackText's
// default 2dp line gap.
const TRACK_INFO_LINES_HEIGHT = FULLSCREEN_TRACK_FONT_SIZE * TRACK_TEXT_LINE_HEIGHT_RATIO * 2
const TRACK_INFO_GAP = TRACK_TEXT_LINE_GAP
// Progress track height from PlayerProgressBar: bar-only. The time row below the
// bar (PlayerProgressSection) is deliberately un-modeled, so collapse thresholds
// engage slightly late — accepted.
const PROGRESS_ROW_CONTENT_HEIGHT = 20
// Time row under the bar (marginTop + one sm line). The collapse thresholds keep
// the bar-only model above; the morph's first-frame area needs the real block.
const PROGRESS_TIME_TEXT_HEIGHT = FONT_SIZES.sm * TRACK_TEXT_LINE_HEIGHT_RATIO
// Fullscreen transport: play button + its bottom gap (the row's applied
// marginBottom) + the actions row. The gap comes from PLAYER_ROWS_GAP so this
// mirror cannot drift from the row style again.
const CONTROLS_AREA_CONTENT_HEIGHT = MIN_TOUCH_TARGET + PLAYER_ROWS_GAP + PLAYER_ACTIONS_ROW_HEIGHT

// Height of the bottom content block above the chrome's bottom padding:
// track info row and its 24dp gap, progress row and its 24dp gap, controls area.
// Mirrors PlayerControlsSection + expandedControlsStyles/expandedLayoutStyles.
// Text rows follow the OS font scale; gaps and controls stay fixed.
const getBottomControlsContentHeight = (fontScale: number) => {
  'worklet'

  return (
    TRACK_INFO_LINES_HEIGHT * fontScale +
    TRACK_INFO_GAP +
    INDENTS.high +
    PROGRESS_ROW_CONTENT_HEIGHT +
    INDENTS.high +
    CONTROLS_AREA_CONTENT_HEIGHT
  )
}

export const BOTTOM_CONTROLS_CONTENT_HEIGHT = getBottomControlsContentHeight(1)

/**
 * Fullscreen middle-area box (the morph slot coordinate space) derived from the
 * window before any layout: the full width and the window height minus the
 * pinned bottom controls block. Seeding the morph with it keeps the first
 * painted artwork frame at the real fullscreen slot instead of deriving a
 * negative top from the expanding sheet's transient mini-sized layout.
 * @param window - Current window dimensions.
 * @param window.height - Window height.
 * @param window.width - Window width.
 * @param bottomPadding - Applied bottom chrome padding of the controls block.
 * @param fontScale - OS font scale the text rows size with.
 */
export const getFullscreenMiddleArea = (
  window: { height: number; width: number },
  bottomPadding: number,
  fontScale: number,
): { height: number; width: number } => {
  'worklet'

  return {
    height: Math.max(
      window.height -
        getBottomControlsContentHeight(fontScale) -
        (INDENTS.low + PROGRESS_TIME_TEXT_HEIGHT * fontScale) -
        bottomPadding,
      0,
    ),
    width: window.width,
  }
}

/**
 * Animated opacity styles of the fullscreen cover and header groups, computed
 * from the live window and chrome geometry.
 *
 * Stays a pure-geometry call: the threshold helper owns the formulas, this hook
 * only feeds it dimensions that are dynamic at runtime (window size, safe-area
 * top inset, chrome bottom padding, wide/compact pill).
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param insetsTop - Applied top safe-area inset of the header chrome.
 */
export const useFullscreenCollapseStyles = (progress: SharedValue<number>, insetsTop: number) => {
  const { fontScale, height, insets, width } = usePlayerViewport()
  const bottomPadding = useBarBottomPadding()
  const isWideLayout = useIsWideLayout()
  const miniPlayerHeight = isWideLayout
    ? PLAYER_SIZES.wideMiniPlayerHeight
    : PLAYER_SIZES.miniPlayerHeight
  const middleArea = getFullscreenMiddleArea({ height, width }, bottomPadding, fontScale)

  // Render-time dims on purpose (the geometry worklets use pre-paint shared
  // values): a one-stale-frame offset is acceptable for an opacity ramp.
  const { coverHideQ, headerHideQ } = getCollapseHideThresholds({
    artworkSize: getFullscreenArtworkFit({
      fontScale,
      insetsLeft: insets.left,
      insetsRight: insets.right,
      insetsTop,
      middleAreaHeight: middleArea.height,
      wide: isWideLayout,
      width,
    }).size,
    controlsHeight: BOTTOM_CONTROLS_CONTENT_HEIGHT + bottomPadding,
    headerHeight: getFullscreenArtworkTopInset(insetsTop),
    pillHeight: height - miniPlayerHeight,
    screenHeight: height,
  })

  return useCollapseHideStyles(progress, { coverHideQ, headerHideQ })
}
