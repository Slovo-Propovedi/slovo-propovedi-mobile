import {
  getSearchPillStretch,
  SEARCH_PILL_HEIGHT,
  SEARCH_PILL_STRETCH_K,
} from './searchPillStretch'

describe('getSearchPillStretch', () => {
  test('stays hidden without an overscroll', () => {
    expect(getSearchPillStretch(0)).toBe(0)
    expect(getSearchPillStretch(-12)).toBe(0)
  })

  test('grows with diminishing returns', () => {
    const firstStep = getSearchPillStretch(10)
    const secondStep = getSearchPillStretch(20) - firstStep

    expect(firstStep).toBeGreaterThan(0)
    expect(secondStep).toBeLessThan(firstStep)
    expect(getSearchPillStretch(SEARCH_PILL_STRETCH_K)).toBe(SEARCH_PILL_STRETCH_K / 2)
  })

  test('never exposes more than the pill height', () => {
    expect(getSearchPillStretch(1000)).toBe(SEARCH_PILL_HEIGHT)
  })
})
