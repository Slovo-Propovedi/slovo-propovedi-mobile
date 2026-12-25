import { APP_MAX_CONTENT_WIDTH } from 'shared/ui/layout'
import { MIN_TOUCH_TARGET } from 'shared/ui/theme'
import { FULLSCREEN_TRACK_FONT_SIZE, getTrackTextHeight } from '../../lib/trackTextMetrics'
import { FAVORITE_CLUSTER_WIDTH } from '../FullscreenContent/favoriteButtonStyles'
import { playerLateralGutterEdge } from '../FullscreenContent/playerLateralGutter'
import { getFullscreenMiddleArea } from '../FullscreenContent/useFullscreenCollapseStyles'
import { type ExpandTitleRect } from './expandTitlePose'

/**
 * Fullscreen TrackInfoRow text-block slot, derived from the window and layout
 * constants (no measurement). Worklet-safe.
 * @param input - Window geometry, font scale, insets and chrome bottom padding.
 * @param input.fontScale - OS font scale.
 * @param input.fullScreenHeight - Full device screen height (web-clamped).
 * @param input.insetsLeft - Left safe-area inset.
 * @param input.insetsRight - Right safe-area inset.
 * @param input.screenWidth - Live window width.
 * @param input.wideBottomInset - Chrome bottom padding.
 */
export const getExpandTitleFullRect = ({
  fontScale,
  fullScreenHeight,
  insetsLeft,
  insetsRight,
  screenWidth,
  wideBottomInset,
}: {
  fontScale: number
  fullScreenHeight: number
  insetsLeft: number
  insetsRight: number
  screenWidth: number
  wideBottomInset: number
}): ExpandTitleRect => {
  'worklet'
  const middleAreaHeight = getFullscreenMiddleArea(
    { height: fullScreenHeight, width: screenWidth },
    wideBottomInset,
    fontScale,
  ).height
  const gutterLeft = playerLateralGutterEdge(insetsLeft)
  const gutterRight = playerLateralGutterEdge(insetsRight)
  const parentWidth = Math.max(0, screenWidth - gutterLeft - gutterRight)
  const rowWidth =
    APP_MAX_CONTENT_WIDTH == null ? parentWidth : Math.min(parentWidth, APP_MAX_CONTENT_WIDTH)
  const rowLeft = gutterLeft + (parentWidth - rowWidth) / 2
  const height = getTrackTextHeight(FULLSCREEN_TRACK_FONT_SIZE, fontScale)
  const rowHeight = Math.max(height, MIN_TOUCH_TARGET)

  return {
    height,
    left: rowLeft,
    top: middleAreaHeight + (rowHeight - height) / 2,
    width: Math.max(0, rowWidth - FAVORITE_CLUSTER_WIDTH),
  }
}
