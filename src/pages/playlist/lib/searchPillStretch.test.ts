import { isSearchPillRevealPull, SEARCH_PILL_REVEAL_THRESHOLD } from './searchPillStretch'

describe('isSearchPillRevealPull', () => {
  test('releases at the reveal threshold and above', () => {
    expect(isSearchPillRevealPull(SEARCH_PILL_REVEAL_THRESHOLD - 1)).toBe(false)
    expect(isSearchPillRevealPull(SEARCH_PILL_REVEAL_THRESHOLD)).toBe(true)
  })
})
