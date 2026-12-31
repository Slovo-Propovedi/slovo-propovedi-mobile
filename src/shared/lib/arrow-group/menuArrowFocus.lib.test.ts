import { getMenuArrowTargetIndex } from './menuArrowFocus.lib'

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
