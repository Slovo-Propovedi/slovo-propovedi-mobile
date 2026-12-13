import { getSliderFocusTarget } from './sliderFocusTarget'

// Three columns of two rows over five items: the last column is one item short.
const GRID = { columnCount: 3, itemCount: 5, rows: 2 }

const target = (currentIndex: number, direction: 'down' | 'left' | 'right' | 'up'): null | number =>
  getSliderFocusTarget({ ...GRID, currentIndex, direction })

describe('getSliderFocusTarget', () => {
  test('moves right to the same row of the next column', () => {
    expect(target(0, 'right')).toBe(2)
    expect(target(1, 'right')).toBe(3)
  })

  test('clamps right to the last item of a shorter column', () => {
    expect(target(3, 'right')).toBe(4)
  })

  test('moves left to the same row of the previous column', () => {
    expect(target(2, 'left')).toBe(0)
    expect(target(3, 'left')).toBe(1)
  })

  test('does not leave the run horizontally', () => {
    expect(target(0, 'left')).toBeNull()
    expect(target(4, 'right')).toBeNull()
  })

  test('moves down one visual row (lower local index)', () => {
    expect(target(1, 'down')).toBe(0)
    expect(target(3, 'down')).toBe(2)
  })

  test('moves up one visual row (higher local index)', () => {
    expect(target(0, 'up')).toBe(1)
    expect(target(2, 'up')).toBe(3)
  })

  test('does not leave the column vertically', () => {
    expect(target(0, 'down')).toBeNull()
    expect(target(1, 'up')).toBeNull()
    // Up from the top row of the last (short) column would leave the run.
    expect(target(4, 'up')).toBeNull()
  })

  test('stays inside a single-column grid', () => {
    const single = { columnCount: 1, itemCount: 2, rows: 2 }
    expect(getSliderFocusTarget({ ...single, currentIndex: 0, direction: 'right' })).toBeNull()
    expect(getSliderFocusTarget({ ...single, currentIndex: 0, direction: 'up' })).toBe(1)
  })
})
