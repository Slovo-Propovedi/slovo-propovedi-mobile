import { getIslandMargin } from './islandInset'

const TARGET_GAP = 24

describe('getIslandMargin', () => {
  test('subtracts the native header inset from the target gap', () => {
    // Android toolbar / iOS navigation bar give a ~16dp leading/trailing inset.
    expect(getIslandMargin(0, 16, TARGET_GAP)).toBe(8)
  })

  test('leaves the margin untouched when the measured gap already matches', () => {
    expect(getIslandMargin(8, TARGET_GAP, TARGET_GAP)).toBe(8)
  })

  test('adds the missing gutter when the header gives no inset at all', () => {
    expect(getIslandMargin(0, 0, TARGET_GAP)).toBe(TARGET_GAP)
  })

  test('never goes negative when the header already exceeds the target', () => {
    expect(getIslandMargin(0, 40, TARGET_GAP)).toBe(0)
  })
})
