import { useCallback, useMemo } from 'react'
import { buildSliderSnapOffsets, getSliderContentWidth } from '../slider-layout.lib'
import { getSliderFocusScrollTarget } from './sliderFocusScrollTarget'
import { type GetColumnScrollTarget } from './sliderScroll.types'

// Ceiling of the fling travel — matches decelerationRate='fast' on native.
const MAX_FLING_TRAVEL_VIEWPORT_RATIO = 1.2

// Scroll geometry of one slider row: the touch snap offsets, the fling ceiling
// and the clamped-centre target focus roving scrolls to.
export const useSliderScrollLayout = ({
  cardWidth,
  columnCount,
  stride,
  viewportWidth,
}: {
  cardWidth: number
  columnCount: number
  stride: number
  viewportWidth: number
}): {
  getColumnScrollTarget: GetColumnScrollTarget
  maxTravelPx: number
  snapOffsets: number[]
} => {
  // maxOffset must use the real measured width: the card layout stays capped
  // so proportions survive on wide screens, but the scrollable run does not.
  const contentWidth = getSliderContentWidth({ cardWidth, columnCount, stride })
  const snapOffsets = useMemo(
    () => buildSliderSnapOffsets({ columnCount, contentWidth, stride, viewportWidth }),
    [columnCount, contentWidth, stride, viewportWidth],
  )
  // Focus scrolls to the column's centre, not to its snap offset: the leading
  // columns share target 0, so only focus past the middle moves the row.
  const getColumnScrollTarget = useCallback(
    (columnIndex: number): null | number =>
      columnIndex < 0 || columnIndex >= columnCount
        ? null
        : getSliderFocusScrollTarget({
            cardWidth,
            columnIndex,
            contentWidth,
            stride,
            viewportWidth,
          }),
    [cardWidth, columnCount, contentWidth, stride, viewportWidth],
  )

  return {
    getColumnScrollTarget,
    maxTravelPx: MAX_FLING_TRAVEL_VIEWPORT_RATIO * viewportWidth,
    snapOffsets,
  }
}
