import {
  getMenuArrowTargetIndex,
  resolveMenuArrowMove,
  resolveMenuTabMove,
} from './menuArrowFocus.lib'

const move = (
  currentIndex: number,
  key: string,
  options: { gridCount?: number; itemCount: number },
) =>
  getMenuArrowTargetIndex({
    currentIndex,
    gridCount: options.gridCount ?? 0,
    itemCount: options.itemCount,
    key,
  })

const resolve = (
  currentIndex: number,
  key: string,
  options: { gridCount?: number; itemCount: number },
) =>
  resolveMenuArrowMove({
    currentIndex,
    gridCount: options.gridCount ?? 0,
    itemCount: options.itemCount,
    key,
  })

describe('getMenuArrowTargetIndex', () => {
  test('without a grid keeps the flat vertical wrap and leaves Left/Right untouched', () => {
    expect(move(0, 'ArrowUp', { itemCount: 3 })).toBe(2)
    expect(move(2, 'ArrowDown', { itemCount: 3 })).toBe(0)
    expect(move(1, 'ArrowDown', { itemCount: 3 })).toBe(2)
    expect(move(0, 'ArrowLeft', { itemCount: 3 })).toBeNull()
    expect(move(0, 'ArrowRight', { itemCount: 3 })).toBeNull()
  })

  test('Left/Right wrap within the primary grid row', () => {
    const options = { gridCount: 3, itemCount: 5 }

    expect(move(0, 'ArrowRight', options)).toBe(1)
    expect(move(2, 'ArrowRight', options)).toBe(0)
    expect(move(0, 'ArrowLeft', options)).toBe(2)
  })

  test('Left/Right on section rows are not owned', () => {
    const options = { gridCount: 3, itemCount: 5 }

    expect(move(3, 'ArrowRight', options)).toBeNull()
    expect(move(4, 'ArrowLeft', options)).toBeNull()
  })

  test('Down from any grid cell enters the first section row', () => {
    const options = { gridCount: 3, itemCount: 5 }

    expect(move(0, 'ArrowDown', options)).toBe(3)
    expect(move(2, 'ArrowDown', options)).toBe(3)
  })

  test('Up from any grid cell wraps to the last section row', () => {
    const options = { gridCount: 3, itemCount: 5 }

    expect(move(0, 'ArrowUp', options)).toBe(4)
    expect(move(2, 'ArrowUp', options)).toBe(4)
  })

  test('Up from the first row and Down from the last row bridge back to the grid', () => {
    const options = { gridCount: 2, itemCount: 4 }

    expect(move(2, 'ArrowUp', options)).toBe(0)
    expect(move(3, 'ArrowDown', options)).toBe(0)
    expect(move(2, 'ArrowDown', options)).toBe(3)
    expect(move(3, 'ArrowUp', options)).toBe(2)
  })

  test('a grid without rows stays on its cell for Up/Down but owns the key', () => {
    const options = { gridCount: 3, itemCount: 3 }

    expect(move(1, 'ArrowUp', options)).toBe(1)
    expect(move(1, 'ArrowDown', options)).toBe(1)
  })

  test('ignores unknown keys and out-of-range indices', () => {
    expect(move(0, 'Enter', { itemCount: 3 })).toBeNull()
    expect(move(-1, 'ArrowDown', { itemCount: 3 })).toBeNull()
    expect(move(3, 'ArrowDown', { itemCount: 3 })).toBeNull()
  })
})

describe('resolveMenuTabMove', () => {
  const tab = (currentIndex: number, options: { itemCount: number; shiftKey?: boolean }) =>
    resolveMenuTabMove({
      currentIndex,
      itemCount: options.itemCount,
      shiftKey: options.shiftKey,
    })

  test('Tab moves to the next item and wraps from the last to the first', () => {
    expect(tab(0, { itemCount: 3 })).toBe(1)
    expect(tab(1, { itemCount: 3 })).toBe(2)
    expect(tab(2, { itemCount: 3 })).toBe(0)
  })

  test('Shift+Tab moves to the previous item and wraps from the first to the last', () => {
    expect(tab(2, { itemCount: 3, shiftKey: true })).toBe(1)
    expect(tab(1, { itemCount: 3, shiftKey: true })).toBe(0)
    expect(tab(0, { itemCount: 3, shiftKey: true })).toBe(2)
  })

  test('follows the flattened grid+rows order across the section boundary', () => {
    // Grid cells are the leading indices, section rows follow them.
    const options = { itemCount: 5 }

    expect(tab(2, options)).toBe(3)
    expect(tab(4, options)).toBe(0)
    expect(tab(3, { ...options, shiftKey: true })).toBe(2)
    expect(tab(0, { ...options, shiftKey: true })).toBe(4)
  })

  test('single-item menu stays on its only item', () => {
    expect(tab(0, { itemCount: 1 })).toBe(0)
    expect(tab(0, { itemCount: 1, shiftKey: true })).toBe(0)
  })

  test('returns null for out-of-range indices', () => {
    expect(tab(-1, { itemCount: 3 })).toBeNull()
    expect(tab(3, { itemCount: 3 })).toBeNull()
  })
})

describe('resolveMenuArrowMove', () => {
  test('reports the pressed direction when Up/Down stays on the same item', () => {
    // Grid without rows: both Up and Down stay on the current cell.
    expect(resolve(1, 'ArrowUp', { gridCount: 3, itemCount: 3 })).toEqual({
      blockedDirection: 'up',
      targetIndex: 1,
    })
    expect(resolve(1, 'ArrowDown', { gridCount: 3, itemCount: 3 })).toEqual({
      blockedDirection: 'down',
      targetIndex: 1,
    })
  })

  test('reports a blocked direction for a single-item menu', () => {
    expect(resolve(0, 'ArrowDown', { itemCount: 1 })).toEqual({
      blockedDirection: 'down',
      targetIndex: 0,
    })
    expect(resolve(0, 'ArrowUp', { itemCount: 1 })).toEqual({
      blockedDirection: 'up',
      targetIndex: 0,
    })
  })

  test('reports no blocked direction when the focus actually moves', () => {
    expect(resolve(0, 'ArrowDown', { itemCount: 3 })).toEqual({
      blockedDirection: null,
      targetIndex: 1,
    })
    expect(resolve(1, 'ArrowDown', { gridCount: 3, itemCount: 5 })).toEqual({
      blockedDirection: null,
      targetIndex: 3,
    })
  })

  test('never reports a blocked direction for horizontal keys', () => {
    // A one-tile grid wraps onto itself horizontally, but only Up/Down pulse.
    expect(resolve(0, 'ArrowRight', { gridCount: 1, itemCount: 2 })).toEqual({
      blockedDirection: null,
      targetIndex: 0,
    })
    expect(resolve(0, 'ArrowLeft', { gridCount: 2, itemCount: 2 })).toEqual({
      blockedDirection: null,
      targetIndex: 1,
    })
  })

  test('returns null for unowned keys and out-of-range indices', () => {
    expect(resolve(0, 'Enter', { itemCount: 3 })).toBeNull()
    expect(resolve(-1, 'ArrowDown', { itemCount: 3 })).toBeNull()
    expect(resolve(3, 'ArrowDown', { itemCount: 3 })).toBeNull()
    expect(resolve(3, 'ArrowRight', { gridCount: 3, itemCount: 5 })).toBeNull()
  })
})
