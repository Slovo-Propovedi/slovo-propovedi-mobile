import {
  getContentPullTranslation,
  getSearchPillOccupiedHeight,
  getSearchPillTopOffset,
  isSearchPillRevealPull,
  PLAYLIST_CONTENT_GAP,
  SEARCH_PILL_HEIGHT,
  SEARCH_PILL_REVEAL_THRESHOLD,
} from './searchPillStretch'

describe('isSearchPillRevealPull', () => {
  test('releases at the reveal threshold and above', () => {
    expect(isSearchPillRevealPull(SEARCH_PILL_REVEAL_THRESHOLD - 1)).toBe(false)
    expect(isSearchPillRevealPull(SEARCH_PILL_REVEAL_THRESHOLD)).toBe(true)
  })
})

describe('getContentPullTranslation', () => {
  const RESERVE = 158

  test('ignores momentum jitter inside the deadband', () => {
    expect(getContentPullTranslation(0, RESERVE)).toBe(0)
  })

  test('resists the pull instead of following it one-to-one', () => {
    const translation = getContentPullTranslation(100, RESERVE)

    expect(translation).toBeGreaterThan(0)
    expect(translation).toBeLessThan(100)
  })

  test('never moves the cover past its top reserve', () => {
    expect(getContentPullTranslation(10_000, RESERVE)).toBe(RESERVE)
  })
})

describe('cover reserve geometry', () => {
  const HEADER_HEIGHT = 90

  test('reserves the full pill height at its final position', () => {
    expect(getSearchPillTopOffset(HEADER_HEIGHT)).toBe(HEADER_HEIGHT + PLAYLIST_CONTENT_GAP)
    expect(getSearchPillOccupiedHeight(HEADER_HEIGHT)).toBe(
      HEADER_HEIGHT + PLAYLIST_CONTENT_GAP + SEARCH_PILL_HEIGHT,
    )
  })
})
