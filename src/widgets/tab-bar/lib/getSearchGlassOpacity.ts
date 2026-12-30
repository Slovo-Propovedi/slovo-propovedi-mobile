import { clampProgress } from './getIslandMath'

// Coverage of the search button by the island's leading edge at which the
// button's own glass starts fading: it stays fully opaque while the island
// overlaps at most this much of the button, then fades out over the last 30%
// of the sweep. Measured island-edge slope on the 200 ms morph is ~1.42 dp/ms,
// so this tail spans ~16 ms — late enough to read as "held until the pill
// covers it", long enough not to pop.
export const SEARCH_GLASS_HOLD_COVERAGE = 0.7

/**
 * Own-glass opacity of the search button from the island's coverage of the
 * button (0 = island short of the button, 1 = island glass fully covers it).
 * HOLD-then-FADE: 1 while coverage is at most SEARCH_GLASS_HOLD_COVERAGE, then
 * a continuous fade to 0 exactly at full coverage. The same curve in reverse is
 * the collapse fade-in: it starts the moment the island uncovers a sliver
 * (coverage < 1), so the exposed right sliver is never bare, and reaches full
 * glass at the hold threshold.
 * @param coverage - Fraction of the button width covered by the island edge.
 */
export const getSearchGlassOpacity = (coverage: number): number => {
  'worklet'
  const hold = SEARCH_GLASS_HOLD_COVERAGE
  const fade = clampProgress((clampProgress(coverage) - hold) / (1 - hold))

  return 1 - fade
}
