import { type SliderFocusDirection } from './sliderFocus.types'

interface SliderFocusTargetOptions {
  columnCount: number
  currentIndex: number
  direction: SliderFocusDirection
  itemCount: number
  rows: number
}

const clampToLastItem = (index: number, itemCount: number): number => Math.min(index, itemCount - 1)

/**
 * Global index of the slide the arrow key moves focus to, or null when the key
 * would leave the run. Columns stack horizontally, rows inside a column are
 * `column-reverse` (higher local index sits visually higher), so 'up' adds a row
 * and 'down' subtracts it. Left/right keep the row and clamp to the last item
 * when the neighbouring column is shorter.
 * @param options - Current slide index, grid shape and arrow direction.
 * @param options.columnCount - Number of horizontal columns in the grid.
 * @param options.currentIndex - Global index of the currently focused slide.
 * @param options.direction - Arrow intent in screen terms.
 * @param options.itemCount - Total number of slides in the run.
 * @param options.rows - Slides stacked in one column.
 */
export const getSliderFocusTarget = ({
  columnCount,
  currentIndex,
  direction,
  itemCount,
  rows,
}: SliderFocusTargetOptions): null | number => {
  const column = Math.floor(currentIndex / rows)
  const row = currentIndex % rows

  switch (direction) {
    case 'down':
      return row === 0 ? null : currentIndex - 1
    case 'left':
      return column === 0 ? null : (column - 1) * rows + row
    case 'right':
      return column + 1 >= columnCount
        ? null
        : clampToLastItem((column + 1) * rows + row, itemCount)
    case 'up': {
      const target = currentIndex + 1

      return row + 1 >= rows || target >= itemCount ? null : target
    }
  }
}
