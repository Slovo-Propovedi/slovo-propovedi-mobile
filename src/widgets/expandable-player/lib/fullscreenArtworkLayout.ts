import { APP_MAX_CONTENT_WIDTH } from 'shared/ui/layout'
import { INDENTS, MIN_TOUCH_TARGET } from 'shared/ui/theme'
import { FAVORITE_CLUSTER_WIDTH } from '../ui/FullscreenContent/favoriteButtonStyles'
import { playerLateralGutterEdge } from '../ui/FullscreenContent/playerLateralGutter'
import {
  FULLSCREEN_ARTWORK_BOTTOM_CLEARANCE,
  FULLSCREEN_ARTWORK_MAX_WIDTH,
  type FullscreenArtworkLayout,
  getFullscreenArtworkSize,
  getFullscreenArtworkTopInset,
  SIDE_ARTWORK_MAX_SIZE,
  SIDE_ARTWORK_MIN_BAND,
  SIDE_ARTWORK_TITLE_GAP,
} from './fullscreenArtworkFit'
import { FULLSCREEN_TRACK_FONT_SIZE, getTrackTextHeight } from './trackTextMetrics'
import {
  getWideArtworkFitCap,
  getWideFullscreenColumnWidth,
  getWidePlayerComposition,
} from './wideFullscreenPlayerLayout'

/** Fullscreen artwork frame, layout mode and the matching title-block slot. */
export interface FullscreenArtworkFit {
  bandHeight: number
  bandTop: number
  centerX: number
  centerY: number
  layout: FullscreenArtworkLayout
  left: number
  size: number
  titleSlotLeft: number
  titleSlotWidth: number
  top: number
}

/**
 * Single source of truth for the fullscreen artwork frame, layout mode and title
 * slot (placeholder, persistent cover, flight pose and title pose all read this).
 * Above the band threshold the square is top-centred; below it the artwork moves
 * to the LEFT of the title block so a narrow landscape always shows a meaningful,
 * never-hidden cover. On wide `left`/`titleSlotLeft`/`centerX` are composition-local;
 * composition-container painters use them as-is, window-absolute ones add `getWidePlayerComposition(...).offsetX`.
 * @param input - Fit inputs.
 * @param input.fontScale - OS font scale (title row height).
 * @param input.insetsLeft - Left safe-area inset.
 * @param input.insetsRight - Right safe-area inset.
 * @param input.insetsTop - Top safe-area inset.
 * @param input.middleAreaHeight - Height of the fullscreen middle area.
 * @param input.width - Live window width.
 * @param input.wide - Wide layout: fit the composition, cap the square beside the panel and the slot row at the wide content column.
 */
export const getFullscreenArtworkFit = ({
  fontScale,
  insetsLeft,
  insetsRight,
  insetsTop,
  middleAreaHeight,
  wide = false,
  width,
}: {
  fontScale: number
  insetsLeft: number
  insetsRight: number
  insetsTop: number
  middleAreaHeight: number
  wide?: boolean
  width: number
}): FullscreenArtworkFit => {
  'worklet'
  const bandTop = getFullscreenArtworkTopInset(insetsTop)
  const bandHeight = Math.max(0, middleAreaHeight - bandTop - FULLSCREEN_ARTWORK_BOTTOM_CLEARANCE)
  const gutterLeft = playerLateralGutterEdge(insetsLeft)
  const gutterRight = playerLateralGutterEdge(insetsRight)
  const compositionWidth = wide ? getWidePlayerComposition(width).width : width
  const parentWidth = Math.max(0, compositionWidth - gutterLeft - gutterRight)
  const columnCap = wide ? getWideFullscreenColumnWidth(width) : APP_MAX_CONTENT_WIDTH
  const rowWidth = columnCap == null ? parentWidth : Math.min(parentWidth, columnCap)
  const rowLeft = gutterLeft + (parentWidth - rowWidth) / 2
  const artworkCap = wide ? getWideArtworkFitCap(width) : FULLSCREEN_ARTWORK_MAX_WIDTH

  if (bandHeight >= SIDE_ARTWORK_MIN_BAND) {
    const size = Math.min(getFullscreenArtworkSize(compositionWidth, bandHeight), artworkCap)

    return {
      bandHeight,
      bandTop,
      centerX: compositionWidth / 2,
      centerY: bandTop + bandHeight / 2,
      layout: 'top',
      left: (compositionWidth - size) / 2,
      size,
      titleSlotLeft: rowLeft,
      titleSlotWidth: Math.max(0, rowWidth - FAVORITE_CLUSTER_WIDTH),
      top: bandTop + (bandHeight - size) / 2,
    }
  }

  const titleHeight = getTrackTextHeight(FULLSCREEN_TRACK_FONT_SIZE, fontScale)
  const titleRowHeight = Math.max(titleHeight, MIN_TOUCH_TARGET)
  const titleCenterY = middleAreaHeight + titleRowHeight / 2
  const titleBottomLimit = middleAreaHeight + titleRowHeight + INDENTS.high
  const verticalRoom = Math.max(
    0,
    Math.min(titleCenterY - bandTop, titleBottomLimit - titleCenterY),
  )
  const horizontalRoom = Math.max(
    0,
    rowWidth - FAVORITE_CLUSTER_WIDTH - SIDE_ARTWORK_TITLE_GAP - MIN_TOUCH_TARGET,
  )
  const size = Math.min(
    artworkCap,
    SIDE_ARTWORK_MAX_SIZE,
    Math.max(MIN_TOUCH_TARGET, verticalRoom * 2),
    horizontalRoom,
  )
  const left = rowLeft

  return {
    bandHeight,
    bandTop,
    centerX: left + size / 2,
    centerY: titleCenterY,
    layout: 'side',
    left,
    size,
    titleSlotLeft: rowLeft + size + SIDE_ARTWORK_TITLE_GAP,
    titleSlotWidth: Math.max(0, rowWidth - FAVORITE_CLUSTER_WIDTH - size - SIDE_ARTWORK_TITLE_GAP),
    top: titleCenterY - size / 2,
  }
}
