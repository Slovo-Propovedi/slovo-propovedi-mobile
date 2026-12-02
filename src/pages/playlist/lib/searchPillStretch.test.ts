import {
  getSearchPillPullStretch,
  getSearchPillStretch,
  isSearchPillRevealPull,
  SEARCH_PILL_HEIGHT,
  SEARCH_PILL_PULL_DEADBAND,
  SEARCH_PILL_REVEAL_THRESHOLD,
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

describe('getSearchPillPullStretch', () => {
  test('ignores momentum jitter inside the deadband', () => {
    expect(getSearchPillPullStretch(0)).toBe(0)
    expect(getSearchPillPullStretch(SEARCH_PILL_PULL_DEADBAND - 1)).toBe(0)
  })

  test('follows the damped curve past the deadband', () => {
    expect(getSearchPillPullStretch(SEARCH_PILL_PULL_DEADBAND)).toBeGreaterThan(0)
    expect(getSearchPillPullStretch(SEARCH_PILL_PULL_DEADBAND)).toBe(
      getSearchPillStretch(SEARCH_PILL_PULL_DEADBAND),
    )
  })
})

describe('isSearchPillRevealPull', () => {
  test('releases at the reveal threshold and above', () => {
    expect(isSearchPillRevealPull(SEARCH_PILL_REVEAL_THRESHOLD - 1)).toBe(false)
    expect(isSearchPillRevealPull(SEARCH_PILL_REVEAL_THRESHOLD)).toBe(true)
  })
})
