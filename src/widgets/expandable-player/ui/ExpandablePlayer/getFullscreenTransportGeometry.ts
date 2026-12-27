import { APP_MAX_CONTENT_WIDTH, PLAYER_TRANSPORT_SLOTS } from 'shared/ui/layout'
import { MIN_TOUCH_TARGET, PLAYER_SIZES } from 'shared/ui/theme'
import { PLAYER_ROWS_GAP } from '../FullscreenContent/expandedControlsStyles'
import { playerLateralGutterEdge } from '../FullscreenContent/playerLateralGutter'

/** Fullscreen transport-row frame and button anchors derived from layout constants. */
export interface FullscreenTransportGeometry {
  centerX: number
  contentLeft: number
  contentWidth: number
  playCenterY: number
  rowHeight: number
  rowTop: number
  sideOffset: number
}

/**
 * Fullscreen transport row geometry (row frame, play centre and side-button
 * offset), derived from the same constants the fullscreen controls layout
 * uses — no measurement. Worklet-safe.
 * @param input - Window, insets and chrome bottom padding.
 * @param input.bottomInset - Chrome bottom padding (the actions row baseline).
 * @param input.fullScreenHeight - Full device screen height (web-clamped).
 * @param input.insetsLeft - Left safe-area inset.
 * @param input.insetsRight - Right safe-area inset.
 * @param input.screenWidth - Live window width.
 */
export const getFullscreenTransportGeometry = ({
  bottomInset,
  fullScreenHeight,
  insetsLeft,
  insetsRight,
  screenWidth,
}: {
  bottomInset: number
  fullScreenHeight: number
  insetsLeft: number
  insetsRight: number
  screenWidth: number
}): FullscreenTransportGeometry => {
  'worklet'
  const gutterLeft = playerLateralGutterEdge(insetsLeft)
  const gutterRight = playerLateralGutterEdge(insetsRight)
  const parentWidth = Math.max(0, screenWidth - gutterLeft - gutterRight)
  const contentWidth =
    APP_MAX_CONTENT_WIDTH == null ? parentWidth : Math.min(parentWidth, APP_MAX_CONTENT_WIDTH)
  const contentLeft = gutterLeft + (parentWidth - contentWidth) / 2
  const centerX = contentLeft + contentWidth / 2
  const rowHeight = Math.max(PLAYER_SIZES.fullscreenPlaySize, MIN_TOUCH_TARGET)
  const playCenterY =
    fullScreenHeight - bottomInset - MIN_TOUCH_TARGET - PLAYER_ROWS_GAP - rowHeight / 2
  const side = PLAYER_TRANSPORT_SLOTS.side
  const center = PLAYER_TRANSPORT_SLOTS.center
  const sideOffset = center.margin + side.margin + (center.size + side.size) / 2

  return {
    centerX,
    contentLeft,
    contentWidth,
    playCenterY,
    rowHeight,
    rowTop: playCenterY - rowHeight / 2,
    sideOffset,
  }
}
