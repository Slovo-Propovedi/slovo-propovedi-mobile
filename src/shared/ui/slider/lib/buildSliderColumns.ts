import { type SliderItemsElement } from '../slider-item/slider-item.types'

/**
 * Splits slider items into columns of `rows` items each. Contiguous slices keep
 * the round-robin row order: column c holds items c*rows..c*rows+rows-1, stacked
 * bottom-up (column-reverse).
 * @param items - Slider items in render order.
 * @param rows - Items stacked in one column.
 * @param columnCount - Number of columns derived from the item count.
 */
export const buildSliderColumns = <D extends object>(
  items: SliderItemsElement<D>[],
  rows: number,
  columnCount: number,
): SliderItemsElement<D>[][] =>
  Array.from({ length: columnCount }, (_, columnIndex) =>
    items.slice(columnIndex * rows, columnIndex * rows + rows),
  )
