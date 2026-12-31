import { MIN_TOUCH_TARGET } from 'shared/ui/theme'
import { getFullscreenArtworkFit } from '../../lib/fullscreenArtworkLayout'
import { FULLSCREEN_TRACK_FONT_SIZE, getTrackTextHeight } from '../../lib/trackTextMetrics'
import { getWidePlayerComposition } from '../../lib/wideFullscreenPlayerLayout'
import { getFullscreenMiddleArea } from '../FullscreenContent/useFullscreenCollapseStyles'
import { type ExpandTitleRect } from './expandTitlePose'

/**
 * Fullscreen TrackInfoRow text-block slot, derived from the window and layout
 * constants (no measurement). Uses the shared artwork fit so the title block
 * sits below the top-centred cover, or shifts RIGHT of the side-by-side cover
 * when the band is too small for a top-centred square. Worklet-safe.
 * @param input - Window geometry, font scale, insets and chrome bottom padding.
 * @param input.fontScale - OS font scale.
 * @param input.fullScreenHeight - Full device window (viewport) height.
 * @param input.insetsLeft - Left safe-area inset.
 * @param input.insetsRight - Right safe-area inset.
 * @param input.insetsTop - Top safe-area inset.
 * @param input.screenWidth - Live window width.
 * @param input.wide - Wide layout: cap the artwork at the wide artwork maximum.
 * @param input.wideBottomInset - Chrome bottom padding.
 */
export const getExpandTitleFullRect = ({
  fontScale,
  fullScreenHeight,
  insetsLeft,
  insetsRight,
  insetsTop,
  screenWidth,
  wide = false,
  wideBottomInset,
}: {
  fontScale: number
  fullScreenHeight: number
  insetsLeft: number
  insetsRight: number
  insetsTop: number
  screenWidth: number
  wide?: boolean
  wideBottomInset: number
}): ExpandTitleRect => {
  'worklet'
  const middleAreaHeight = getFullscreenMiddleArea(
    { height: fullScreenHeight, width: screenWidth },
    wideBottomInset,
    fontScale,
  ).height
  const fit = getFullscreenArtworkFit({
    fontScale,
    insetsLeft,
    insetsRight,
    insetsTop,
    middleAreaHeight,
    wide,
    width: screenWidth,
  })
  const height = getTrackTextHeight(FULLSCREEN_TRACK_FONT_SIZE, fontScale)
  const rowHeight = Math.max(height, MIN_TOUCH_TARGET)
  const wideOffsetX = wide ? getWidePlayerComposition(screenWidth).offsetX : 0

  return {
    height,
    left: fit.titleSlotLeft + wideOffsetX,
    top: middleAreaHeight + (rowHeight - height) / 2,
    width: fit.titleSlotWidth,
  }
}
