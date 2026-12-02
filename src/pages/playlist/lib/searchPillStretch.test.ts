import {
  getContentPullTranslation,
  getSearchPillOccupiedHeight,
  getSearchPillTopOffset,
  getSearchPillUnrollHeight,
  isSearchPillRevealPull,
  PLAYLIST_CONTENT_GAP,
  SEARCH_PILL_HEIGHT,
  SEARCH_PILL_REVEAL_THRESHOLD,
  SEARCH_PILL_UNROLL_DRAG_CAP,
  SEARCH_PILL_UNROLL_START,
  SEARCH_PILL_UNROLL_STRIP,
} from './searchPillStretch'

describe('isSearchPillRevealPull', () => {
  test('releases at the reveal threshold and above', () => {
    expect(isSearchPillRevealPull(SEARCH_PILL_REVEAL_THRESHOLD - 1)).toBe(false)
    expect(isSearchPillRevealPull(SEARCH_PILL_REVEAL_THRESHOLD)).toBe(true)
  })
})

describe('getSearchPillUnrollHeight', () => {
  test('stays hidden before the start threshold', () => {
    expect(getSearchPillUnrollHeight(SEARCH_PILL_UNROLL_START - 1)).toBe(0)
  })

  test('starts as a narrow strip at the start threshold', () => {
    expect(getSearchPillUnrollHeight(SEARCH_PILL_UNROLL_START)).toBe(SEARCH_PILL_UNROLL_STRIP)
  })

  test('grows with the drag and caps below full before completion', () => {
    const atStart = getSearchPillUnrollHeight(SEARCH_PILL_UNROLL_START)
    const mid = getSearchPillUnrollHeight(
      (SEARCH_PILL_UNROLL_START + SEARCH_PILL_REVEAL_THRESHOLD) / 2,
    )
    const atCompletion = getSearchPillUnrollHeight(SEARCH_PILL_REVEAL_THRESHOLD)

    expect(mid).toBeGreaterThan(atStart)
    expect(atCompletion).toBe(SEARCH_PILL_UNROLL_DRAG_CAP)
    expect(atCompletion).toBeLessThan(SEARCH_PILL_HEIGHT)
  })

  test('never exceeds the drag cap however far the pull goes', () => {
    expect(getSearchPillUnrollHeight(SEARCH_PILL_REVEAL_THRESHOLD * 10)).toBe(
      SEARCH_PILL_UNROLL_DRAG_CAP,
    )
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
