import {
  CONTENT_PULL_RESISTANCE_K,
  getContentPullTranslation,
  isSearchPillRevealPull,
  SEARCH_PILL_HEIGHT,
  SEARCH_PILL_PULL_DEADBAND,
  SEARCH_PILL_REVEAL_THRESHOLD,
} from './searchPillStretch'

describe('getContentPullTranslation', () => {
  test('keeps the content in place without a pull', () => {
    expect(getContentPullTranslation(0)).toBe(0)
    expect(getContentPullTranslation(-12)).toBe(0)
  })

  test('ignores momentum jitter inside the deadband', () => {
    expect(getContentPullTranslation(SEARCH_PILL_PULL_DEADBAND - 1)).toBe(0)
  })

  test('yields with diminishing returns past the deadband', () => {
    const firstStep = getContentPullTranslation(10)
    const secondStep = getContentPullTranslation(20) - firstStep

    expect(getContentPullTranslation(SEARCH_PILL_PULL_DEADBAND)).toBeGreaterThan(0)
    expect(firstStep).toBeGreaterThan(0)
    expect(secondStep).toBeLessThan(firstStep)
    expect(getContentPullTranslation(CONTENT_PULL_RESISTANCE_K)).toBe(CONTENT_PULL_RESISTANCE_K / 2)
  })

  test('never translates the content farther than the pill height', () => {
    expect(getContentPullTranslation(1000)).toBe(SEARCH_PILL_HEIGHT)
  })

  test('the reveal threshold is crossed while the content has only partly yielded', () => {
    const atRelease = getContentPullTranslation(SEARCH_PILL_REVEAL_THRESHOLD)

    expect(atRelease).toBeGreaterThan(0)
    expect(atRelease).toBeLessThan(SEARCH_PILL_HEIGHT)
  })
})

describe('isSearchPillRevealPull', () => {
  test('releases at the reveal threshold and above', () => {
    expect(isSearchPillRevealPull(SEARCH_PILL_REVEAL_THRESHOLD - 1)).toBe(false)
    expect(isSearchPillRevealPull(SEARCH_PILL_REVEAL_THRESHOLD)).toBe(true)
  })
})
