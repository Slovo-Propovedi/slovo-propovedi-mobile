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
 * would leave the run vertically. Columns stack horizontally, rows inside a
 * column are `column-reverse` (higher local index sits visually higher), so
 * 'up' adds a row and 'down' subtracts it. Left/right keep the row and wrap
 * within the run: Left from the first column goes to the last column, Right
 * from the last column goes to the first column, clamping to the last item when
 * the target column is shorter.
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
    case 'left': {
      const targetColumn = column === 0 ? columnCount - 1 : column - 1

      return clampToLastItem(targetColumn * rows + row, itemCount)
    }
    case 'right': {
      const targetColumn = column + 1 >= columnCount ? 0 : column + 1

      return clampToLastItem(targetColumn * rows + row, itemCount)
    }
    case 'up': {
      const target = currentIndex + 1

      return row + 1 >= rows || target >= itemCount ? null : target
    }
  }
}
