import {
  clampPullTranslation,
  getContentPullTranslation,
  getPillClipHeight,
  getPinnedPillTranslation,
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

  test('settles to rest for non-finite or non-positive inputs', () => {
    expect(getContentPullTranslation(Number.NaN, RESERVE)).toBe(0)
    expect(getContentPullTranslation(100, Number.NaN)).toBe(0)
    expect(getContentPullTranslation(100, 0)).toBe(0)
    expect(getContentPullTranslation(100, -10)).toBe(0)
    expect(getContentPullTranslation(Number.POSITIVE_INFINITY, RESERVE)).toBe(0)
  })

  test('caps the pull at a tv-sized reserve', () => {
    // 56 dp native header + 8 dp gap + 60 dp pill.
    const TV_RESERVE = 124

    expect(getContentPullTranslation(10_000, TV_RESERVE)).toBe(TV_RESERVE)
  })
})

describe('clampPullTranslation', () => {
  const RESERVE = 158

  test('rests at zero and follows a pull up to the reserve', () => {
    expect(clampPullTranslation(0, RESERVE)).toBe(0)
    expect(clampPullTranslation(42, RESERVE)).toBe(42)
    expect(clampPullTranslation(RESERVE * 10, RESERVE)).toBe(RESERVE)
  })

  test('never returns a non-finite translation', () => {
    expect(clampPullTranslation(Number.NaN, RESERVE)).toBe(0)
    expect(clampPullTranslation(42, Number.NaN)).toBe(0)
    expect(clampPullTranslation(Number.POSITIVE_INFINITY, RESERVE)).toBe(0)
    expect(clampPullTranslation(42, Number.POSITIVE_INFINITY)).toBe(0)
  })

  test('clamps negative inputs to zero', () => {
    expect(clampPullTranslation(-40, RESERVE)).toBe(0)
    expect(clampPullTranslation(42, -10)).toBe(0)
  })

  test('treats a zero reserve as no translation', () => {
    expect(clampPullTranslation(42, 0)).toBe(0)
  })
})

describe('pill clip and pin geometry', () => {
  test('pins by the non-negative scroll offset', () => {
    expect(getPinnedPillTranslation(120)).toBe(120)
    expect(getPinnedPillTranslation(-30)).toBe(0)
    expect(getPinnedPillTranslation(Number.NaN)).toBe(0)
    expect(getPinnedPillTranslation(Number.POSITIVE_INFINITY)).toBe(0)
  })

  test('clamps the revealed clip height to a finite non-negative height', () => {
    expect(getPillClipHeight(30)).toBe(30)
    expect(getPillClipHeight(-5)).toBe(0)
    expect(getPillClipHeight(Number.NaN)).toBe(0)
    expect(getPillClipHeight(Number.POSITIVE_INFINITY)).toBe(0)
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

  test('treats an unresolved header height as zero', () => {
    expect(getSearchPillTopOffset(Number.NaN)).toBe(PLAYLIST_CONTENT_GAP)
    expect(getSearchPillOccupiedHeight(Number.NaN)).toBe(PLAYLIST_CONTENT_GAP + SEARCH_PILL_HEIGHT)
    expect(getSearchPillOccupiedHeight(-20)).toBe(PLAYLIST_CONTENT_GAP + SEARCH_PILL_HEIGHT)
  })

  test('reserves the tv header gap and pill from the native header height', () => {
    const TV_HEADER_HEIGHT = 56

    expect(getSearchPillTopOffset(TV_HEADER_HEIGHT)).toBe(64)
    expect(getSearchPillOccupiedHeight(TV_HEADER_HEIGHT)).toBe(124)
  })
})
