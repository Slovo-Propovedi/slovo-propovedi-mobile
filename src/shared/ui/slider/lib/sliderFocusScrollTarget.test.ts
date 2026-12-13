import { SliderItemSize } from '../slider-item/slider-item.types'
import { getSliderCardLayout, getSliderContentWidth, SLIDER_REST_INSET } from '../slider-layout.lib'
import { getSliderFocusScrollTarget } from './sliderFocusScrollTarget'

const VIEWPORT_WIDTH = 390
const layout = getSliderCardLayout(SliderItemSize.Small, VIEWPORT_WIDTH)
const COLUMN_COUNT = 10
const contentWidth = getSliderContentWidth({
  cardWidth: layout.cardWidth,
  columnCount: COLUMN_COUNT,
  stride: layout.stride,
})
const maxScrollOffset = contentWidth - VIEWPORT_WIDTH

const targetFor = (columnIndex: number) =>
  getSliderFocusScrollTarget({
    cardWidth: layout.cardWidth,
    columnIndex,
    contentWidth,
    stride: layout.stride,
    viewportWidth: VIEWPORT_WIDTH,
  })

describe('getSliderFocusScrollTarget', () => {
  test('keeps the leading columns at the start instead of scrolling', () => {
    // The centre of the first columns is still left of the viewport centre, so
    // focus roving there must not move the row at all.
    expect(targetFor(0)).toBe(0)
    expect(targetFor(1)).toBe(0)
  })

  test('centres a middle column', () => {
    const columnCenter = SLIDER_REST_INSET + 2 * layout.stride + layout.cardWidth / 2

    expect(targetFor(2)).toBeCloseTo(columnCenter - VIEWPORT_WIDTH / 2, 5)
  })

  test('grows by one stride per column inside the window', () => {
    expect(targetFor(3) - targetFor(2)).toBeCloseTo(layout.stride, 5)
  })

  test('clamps to the maximum scroll offset at the far end', () => {
    expect(targetFor(COLUMN_COUNT - 1)).toBeCloseTo(maxScrollOffset, 5)
    expect(targetFor(COLUMN_COUNT)).toBeCloseTo(maxScrollOffset, 5)
  })

  test('returns zero while the content still fits the viewport', () => {
    const narrowContent = getSliderContentWidth({
      cardWidth: layout.cardWidth,
      columnCount: 1,
      stride: layout.stride,
    })

    expect(
      getSliderFocusScrollTarget({
        cardWidth: layout.cardWidth,
        columnIndex: 0,
        contentWidth: narrowContent,
        stride: layout.stride,
        viewportWidth: VIEWPORT_WIDTH,
      }),
    ).toBe(0)
  })
})
