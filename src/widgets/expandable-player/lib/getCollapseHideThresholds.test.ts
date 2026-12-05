import { getCollapseHideThresholds } from './getCollapseHideThresholds'

// Geometry shared by the formula tests: expanded content height, collapsed pill
// height, header band, controls section and square artwork.
const BASE = {
  artworkSize: 300,
  controlsHeight: 200,
  headerHeight: 100,
  pillHeight: 900,
  screenHeight: 1000,
}

describe('getCollapseHideThresholds', () => {
  test('hides the cover when the header reaches it', () => {
    const { coverHideQ } = getCollapseHideThresholds(BASE)

    // (S - C - 2*headerH - A) / pillH
    expect(coverHideQ).toBeCloseTo((1000 - 200 - 200 - 300) / 900, 10)
  })

  test('hides the header when it reaches the bottom content', () => {
    const { headerHideQ } = getCollapseHideThresholds(BASE)

    // (S - C - headerH) / pillH
    expect(headerHideQ).toBeCloseTo((1000 - 200 - 100) / 900, 10)
  })

  test('clamps a cover threshold below zero to zero', () => {
    const { coverHideQ } = getCollapseHideThresholds({
      ...BASE,
      artworkSize: 600,
      screenHeight: 500,
    })

    expect(coverHideQ).toBe(0)
  })

  test('clamps a header threshold above one to one', () => {
    const { headerHideQ } = getCollapseHideThresholds({
      ...BASE,
      screenHeight: 3000,
    })

    expect(headerHideQ).toBe(1)
  })

  test('header never hides before the cover', () => {
    const samples = [
      BASE,
      { ...BASE, artworkSize: 600, screenHeight: 500 },
      { ...BASE, screenHeight: 3000 },
      { ...BASE, controlsHeight: 320, headerHeight: 140, pillHeight: 760 },
    ]

    for (const input of samples) {
      const { coverHideQ, headerHideQ } = getCollapseHideThresholds(input)

      expect(headerHideQ).toBeGreaterThanOrEqual(coverHideQ)
    }
  })
})
