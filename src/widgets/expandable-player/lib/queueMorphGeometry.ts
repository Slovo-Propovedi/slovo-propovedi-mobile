import { FONT_SIZES, INDENTS, MIN_TOUCH_TARGET } from 'shared/ui/theme'
import { type ExpandFlightGeometry } from '../model/expandFlightContext'
import { headerControlTop } from '../ui/FullscreenContent/expandedControlsStyles'
import { FAVORITE_CLUSTER_WIDTH } from '../ui/FullscreenContent/favoriteButtonStyles'
import { playerLateralGutterEdge } from '../ui/FullscreenContent/playerLateralGutter'
import { PLAYLIST_COMPACT_COVER_SIZE } from '../ui/FullscreenContent/PlaylistInlineView.styles'
import { getFullscreenMiddleArea } from '../ui/FullscreenContent/useFullscreenCollapseStyles'
import { getFullscreenArtworkFit } from './fullscreenArtworkLayout'
import { FULLSCREEN_TRACK_FONT_SIZE, getTrackTextHeight } from './trackTextMetrics'
import { getWidePlayerComposition } from './wideFullscreenPlayerLayout'

/** Screen rectangle of one persistent layer slot. */
export interface QueueRect {
  height: number
  left: number
  top: number
  width: number
}

/** Compact-row slots plus the panel clip edge, in window coordinates. */
interface QueueCompactSlots {
  clipTop: number
  cover: { left: number; size: number; top: number }
  favorites: QueueRect
  title: QueueRect
}

/**
 * Compact queue row geometry derived from the same layout constants the
 * compact row uses, so the persistent layers land on its slots without
 * measurement. The title height is the fullscreen block uniformly scaled to
 * the compact font size, keeping one uniform glyph scale across the flight.
 * Worklet-safe.
 * @param channels - Shared pre-paint flight geometry channels.
 */
export const getQueueCompactSlots = (channels: ExpandFlightGeometry): QueueCompactSlots => {
  'worklet'
  const screenWidth = channels.screenWidthShared.value
  const fontScale = channels.fontScaleShared.value
  const rowLeft = playerLateralGutterEdge(channels.leftInsetShared.value)
  const rowRight = playerLateralGutterEdge(channels.rightInsetShared.value)
  const rowTop = headerControlTop(channels.topInsetShared.value) + MIN_TOUCH_TARGET + INDENTS.low
  const rowWidth = Math.max(0, screenWidth - rowLeft - rowRight)
  const fullTitleHeight = getTrackTextHeight(FULLSCREEN_TRACK_FONT_SIZE, fontScale)
  const titleHeight = fullTitleHeight * (FONT_SIZES.lg / FULLSCREEN_TRACK_FONT_SIZE)
  const titleWidth = Math.max(
    0,
    rowWidth - PLAYLIST_COMPACT_COVER_SIZE - INDENTS.middle - FAVORITE_CLUSTER_WIDTH,
  )

  return {
    clipTop: rowTop,
    cover: { left: rowLeft, size: PLAYLIST_COMPACT_COVER_SIZE, top: rowTop },
    favorites: {
      height: MIN_TOUCH_TARGET,
      left: rowLeft + rowWidth - FAVORITE_CLUSTER_WIDTH,
      top: rowTop + (PLAYLIST_COMPACT_COVER_SIZE - MIN_TOUCH_TARGET) / 2,
      width: FAVORITE_CLUSTER_WIDTH,
    },
    title: {
      height: titleHeight,
      left: rowLeft + PLAYLIST_COMPACT_COVER_SIZE + INDENTS.middle,
      top: rowTop + (PLAYLIST_COMPACT_COVER_SIZE - titleHeight) / 2,
      width: titleWidth,
    },
  }
}

/**
 * Fullscreen TrackInfoRow favorites slot derived from the shared artwork fit:
 * the right edge of the title row, vertically centred in that row. Worklet-safe.
 * @param input - Window geometry, insets, font scale and chrome bottom padding.
 * @param input.fontScale - OS font scale.
 * @param input.fullScreenHeight - Window height.
 * @param input.insetsLeft - Left safe-area inset.
 * @param input.insetsRight - Right safe-area inset.
 * @param input.insetsTop - Top safe-area inset.
 * @param input.screenWidth - Window width.
 * @param input.wide - Wide layout: cap the artwork at the wide artwork maximum.
 * @param input.wideBottomInset - Chrome bottom padding.
 */
export const getFullscreenFavoritesRect = ({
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
}): QueueRect => {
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
  const titleHeight = getTrackTextHeight(FULLSCREEN_TRACK_FONT_SIZE, fontScale)
  const rowHeight = Math.max(titleHeight, MIN_TOUCH_TARGET)
  const wideOffsetX = wide ? getWidePlayerComposition(screenWidth).offsetX : 0

  return {
    height: MIN_TOUCH_TARGET,
    left: fit.titleSlotLeft + fit.titleSlotWidth + wideOffsetX,
    top: middleAreaHeight + (rowHeight - MIN_TOUCH_TARGET) / 2,
    width: FAVORITE_CLUSTER_WIDTH,
  }
}
