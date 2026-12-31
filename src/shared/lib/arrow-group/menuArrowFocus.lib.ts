const isHorizontalKey = (key: string): boolean => key === 'ArrowLeft' || key === 'ArrowRight'

const isVerticalKey = (key: string): boolean => key === 'ArrowUp' || key === 'ArrowDown'

/**
 * Resolves the next focused member for one arrow key of a menu with an optional
 * primary action grid: the first `gridCount` members form one horizontal row
 * (Left/Right wrap inside it); the rest are section rows. Vertical moves treat
 * the grid as the top level, so Down enters the first row, Up wraps to the last
 * row, and the first/last row bridge back to the first grid cell. Without a
 * grid the legacy flat Up/Down wrap stays unchanged. Returns null when the key
 * is not owned (Left/Right on section rows, non-arrow keys, bad index).
 * @param params - Current member index, grid size, member count and key.
 * @param params.currentIndex - Index of the currently focused menu item.
 * @param params.gridCount - Leading members rendered in the primary grid row.
 * @param params.itemCount - Total focusable menu members.
 * @param params.key - DOM keyboard key value.
 * @returns Target member index, the same index for an owned no-op move, or null.
 */
export const getMenuArrowTargetIndex = ({
  currentIndex,
  gridCount,
  itemCount,
  key,
}: {
  currentIndex: number
  gridCount: number
  itemCount: number
  key: string
}): null | number => {
  if (currentIndex < 0 || currentIndex >= itemCount) return null
  if (!isHorizontalKey(key) && !isVerticalKey(key)) return null

  const grid = Math.min(Math.max(gridCount, 0), itemCount)

  if (isHorizontalKey(key)) {
    if (grid === 0 || currentIndex >= grid) return null
    const step = key === 'ArrowLeft' ? -1 : 1

    return (currentIndex + step + grid) % grid
  }

  const step = key === 'ArrowUp' ? -1 : 1
  if (grid === 0) return (currentIndex + step + itemCount) % itemCount

  const rowsCount = itemCount - grid
  if (rowsCount === 0) return currentIndex

  const levelCount = rowsCount + 1
  const currentLevel = currentIndex < grid ? 0 : currentIndex - grid + 1
  const nextLevel = (currentLevel + step + levelCount) % levelCount

  return nextLevel === 0 ? 0 : grid + nextLevel - 1
}
