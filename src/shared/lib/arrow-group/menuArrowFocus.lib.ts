const isHorizontalKey = (key: string): boolean => key === 'ArrowLeft' || key === 'ArrowRight'

const isVerticalKey = (key: string): boolean => key === 'ArrowUp' || key === 'ArrowDown'

interface MenuArrowMoveParams {
  currentIndex: number
  gridCount: number
  itemCount: number
  key: string
}

/**
 * Outcome of one arrow key press in a menu: the member to focus and, for
 * vertical keys that stay on the current member, the pressed direction (the
 * menu is at that edge and can pulse its jelly instead of moving focus).
 */
interface MenuArrowOutcome {
  /** `up`/`down` when an owned vertical key cannot move, else null. */
  blockedDirection: 'down' | 'up' | null
  targetIndex: number
}

/**
 * Resolves one arrow key of a menu with an optional primary action grid: the
 * first `gridCount` members form one horizontal row (Left/Right wrap inside
 * it); the rest are section rows. Vertical moves treat the grid as the top
 * level, so Down enters the first row, Up wraps to the last row, and the
 * first/last row bridge back to the first grid cell. Without a grid the legacy
 * flat Up/Down wrap stays unchanged. Returns null when the key is not owned
 * (Left/Right on section rows, non-arrow keys, bad index).
 * @param params - Current member index, grid size, member count and key.
 * @param params.currentIndex - Index of the currently focused menu item.
 * @param params.gridCount - Leading members rendered in the primary grid row.
 * @param params.itemCount - Total focusable menu members.
 * @param params.key - DOM keyboard key value.
 * @returns Target member plus blocked-direction signal, or null if unowned.
 */
export const resolveMenuArrowMove = ({
  currentIndex,
  gridCount,
  itemCount,
  key,
}: MenuArrowMoveParams): MenuArrowOutcome | null => {
  if (currentIndex < 0 || currentIndex >= itemCount) return null
  if (!isHorizontalKey(key) && !isVerticalKey(key)) return null

  const grid = Math.min(Math.max(gridCount, 0), itemCount)

  if (isHorizontalKey(key)) {
    if (grid === 0 || currentIndex >= grid) return null
    const step = key === 'ArrowLeft' ? -1 : 1

    return { blockedDirection: null, targetIndex: (currentIndex + step + grid) % grid }
  }

  const step = key === 'ArrowUp' ? -1 : 1
  const targetIndex = resolveVerticalTarget({ currentIndex, grid, itemCount, step })
  const blockedDirection = targetIndex === currentIndex ? (key === 'ArrowUp' ? 'up' : 'down') : null

  return { blockedDirection, targetIndex }
}

const resolveVerticalTarget = ({
  currentIndex,
  grid,
  itemCount,
  step,
}: {
  currentIndex: number
  grid: number
  itemCount: number
  step: number
}): number => {
  if (grid === 0) return (currentIndex + step + itemCount) % itemCount

  const rowsCount = itemCount - grid
  if (rowsCount === 0) return currentIndex

  const levelCount = rowsCount + 1
  const currentLevel = currentIndex < grid ? 0 : currentIndex - grid + 1
  const nextLevel = (currentLevel + step + levelCount) % levelCount

  return nextLevel === 0 ? 0 : grid + nextLevel - 1
}

/**
 * Target member index for one arrow key of a menu (see resolveMenuArrowMove).
 * @param params - Current member index, grid size, member count and key.
 * @returns Target member index, the same index for an owned no-op move, or null.
 */
export const getMenuArrowTargetIndex = (params: MenuArrowMoveParams): null | number =>
  resolveMenuArrowMove(params)?.targetIndex ?? null

/**
 * Resolves one Tab press inside an open menu: Tab steps to the next member and
 * Shift+Tab to the previous one, wrapping at both ends over the flattened
 * member order (primary grid cells first, then section rows). A single-item
 * menu stays on its only member so the key is still owned. Returns null only
 * for an out-of-range index (the key is then not owned by the menu).
 * @param params - Current member index, member count and Shift modifier state.
 * @param params.currentIndex - Index of the currently focused menu item.
 * @param params.itemCount - Total focusable menu members.
 * @param params.shiftKey - True when Shift is held (backward step).
 * @returns Target member index, or null when the index is out of range.
 */
export const resolveMenuTabMove = ({
  currentIndex,
  itemCount,
  shiftKey = false,
}: {
  currentIndex: number
  itemCount: number
  shiftKey?: boolean
}): null | number => {
  if (currentIndex < 0 || currentIndex >= itemCount) return null

  const step = shiftKey ? -1 : 1

  return (currentIndex + step + itemCount) % itemCount
}
