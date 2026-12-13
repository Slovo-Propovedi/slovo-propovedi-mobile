import { SLIDER_REST_INSET } from '../slider-layout.lib'

// ScrollLeft that puts a column's centre at the viewport centre, clamped to the
// scrollable range. Focus roving uses it INSTEAD of the column's snap offset:
// the leading columns already fit before the middle, so their target is 0 and
// the row stays put until focus crosses the middle; the far columns stop at the
// maximum offset instead of running past the end.
export const getSliderFocusScrollTarget = ({
  cardWidth,
  columnIndex,
  contentWidth,
  stride,
  viewportWidth,
}: {
  cardWidth: number
  columnIndex: number
  contentWidth: number
  stride: number
  viewportWidth: number
}): number => {
  const columnCenter = SLIDER_REST_INSET + columnIndex * stride + cardWidth / 2
  const maxOffset = Math.max(contentWidth - viewportWidth, 0)

  return Math.min(Math.max(columnCenter - viewportWidth / 2, 0), maxOffset)
}
