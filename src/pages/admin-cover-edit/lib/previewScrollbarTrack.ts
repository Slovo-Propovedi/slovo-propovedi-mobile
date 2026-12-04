import { type Rect } from './samplingGeometry'
import { SCROLLBAR_SCREEN_INSET, SCROLLBAR_THICKNESS } from './scrollbarGeometry'

/**
 * Screen bounds of one scrollbar track for the fullscreen image viewer. Unlike
 * the sampling overlay there are no glass islands on the image: the horizontal
 * bar sits above the bottom safe-area inset and the vertical bar spans the
 * available height inside the right screen edge.
 * @param params - Bar axis, safe-area insets and screen size.
 * @param params.axis - Vertical bar on the right or horizontal bar at the bottom.
 * @param params.bottomInset - Bottom safe-area inset (system navigation bar).
 * @param params.topInset - Top safe-area inset.
 * @param params.viewportHeight - Screen height.
 * @param params.viewportWidth - Screen width.
 */
export const previewScrollbarTrackRect = ({
  axis,
  bottomInset,
  topInset,
  viewportHeight,
  viewportWidth,
}: {
  axis: 'horizontal' | 'vertical'
  bottomInset: number
  topInset: number
  viewportHeight: number
  viewportWidth: number
}): Rect => {
  const horizontalTop = viewportHeight - bottomInset - SCROLLBAR_SCREEN_INSET - SCROLLBAR_THICKNESS

  if (axis === 'horizontal')
    return { height: SCROLLBAR_THICKNESS, left: 0, top: horizontalTop, width: viewportWidth }

  const top = topInset + SCROLLBAR_SCREEN_INSET

  return {
    height: Math.max(0, horizontalTop - top),
    left: Math.max(0, viewportWidth - SCROLLBAR_SCREEN_INSET - SCROLLBAR_THICKNESS),
    top,
    width: SCROLLBAR_THICKNESS,
  }
}
