import { BAR_BOTTOM_INSET_MIN, BAR_ROW_MIN_HEIGHT, getBarSideInset } from 'shared/ui/layout'
import { getIslandStyle } from './getIslandStyle'
import { getSearchButtonGeometry } from './getSearchButtonGeometry'
import { SEARCH_GLASS_HOLD_COVERAGE } from './getSearchGlassOpacity'
import { getTabIslandMetrics } from './getTabIslandMetrics'

const BASE_WIDTH = 400
const TAB_BAR_HEIGHT = BAR_ROW_MIN_HEIGHT + BAR_BOTTOM_INSET_MIN
const ROUTE_COUNT = 3
const METRICS = getTabIslandMetrics({
  baseWidth: BASE_WIDTH,
  hideSearch: false,
  isForceExpanded: false,
  routeCount: ROUTE_COUNT,
})

const geometryAt = (progress: number) =>
  getSearchButtonGeometry({
    contentWidth: BASE_WIDTH,
    expandedIslandWidth: METRICS.expandedIslandWidth,
    expandedSearchWidth: METRICS.compactSlotWidth,
    expandedTabWidth: METRICS.compactSlotWidth,
    oneLineProgress: progress,
    routeCount: ROUTE_COUNT,
    screenWidth: BASE_WIDTH,
    separation: progress,
    tabBarHeight: TAB_BAR_HEIGHT,
  })

const islandWidthAt = (progress: number) =>
  getIslandStyle(progress, { expandedWidth: METRICS.expandedIslandWidth }, 0, progress, false).width

// Fraction of the search button covered by the island's leading edge at a
// given morph progress: 0 while the island is short of the button, 1 once the
// island glass fully covers it. The layout is column-centred; on this phone
// width the column inset is 0 so the button's rect is directly comparable.
const islandCoverageAt = (progress: number) => {
  const geometry = geometryAt(progress)
  const islandRight = getBarSideInset(progress) + islandWidthAt(progress)
  const buttonLeft = geometry.left
  const cover = (islandRight - buttonLeft) / geometry.width

  return Math.min(Math.max(cover, 0), 1)
}

// Progress sample stepping across the expand direction (1 -> 0).
const EXPAND_STEPS = Array.from({ length: 500 }, (_, index) => 1 - index / 500)

// Find a progress whose coverage sits closest to a target coverage.
const progressAtCoverage = (target: number) => {
  let best = EXPAND_STEPS[0]

  for (const progress of EXPAND_STEPS)
    if (Math.abs(islandCoverageAt(progress) - target) < Math.abs(islandCoverageAt(best) - target))
      best = progress

  return best
}

describe('search glass handover across the bar morph', () => {
  test('keeps the own glass hidden at the expanded rest (it sits on the island glass)', () => {
    expect(geometryAt(0).glassOpacity).toBe(0)
  })

  test('owns the substrate at the collapsed rest (the island is a far circle)', () => {
    expect(geometryAt(1).glassOpacity).toBe(1)
  })

  test('holds the own glass fully opaque across the whole hold window', () => {
    for (const target of [0, 0.2, 0.5, SEARCH_GLASS_HOLD_COVERAGE]) {
      const progress = progressAtCoverage(target)
      const coverage = islandCoverageAt(progress)

      expect(coverage).toBeLessThanOrEqual(SEARCH_GLASS_HOLD_COVERAGE + 1e-9)
      expect(geometryAt(progress).glassOpacity).toBe(1)
    }
  })

  test('fades only in the tail window, reaching transparent exactly at full coverage', () => {
    for (const target of [0.75, 0.85, 0.95]) {
      const progress = progressAtCoverage(target)
      const coverage = islandCoverageAt(progress)
      const expected =
        1 - (coverage - SEARCH_GLASS_HOLD_COVERAGE) / (1 - SEARCH_GLASS_HOLD_COVERAGE)

      expect(coverage).toBeGreaterThan(SEARCH_GLASS_HOLD_COVERAGE)
      expect(coverage).toBeLessThan(1)
      expect(geometryAt(progress).glassOpacity).toBeCloseTo(expected, 6)
      expect(geometryAt(progress).glassOpacity).toBeLessThan(1)
      expect(geometryAt(progress).glassOpacity).toBeGreaterThan(0)
    }
    expect(geometryAt(0).glassOpacity).toBe(0)
  })

  test('widens the fade into a short tail (not a one-frame pop, not a long translucency)', () => {
    const fading = EXPAND_STEPS.filter(progress => {
      const opacity = geometryAt(progress).glassOpacity

      return opacity > 0 && opacity < 1
    })
    const span = Math.max(...fading) - Math.min(...fading)

    // Measured island-edge slope ~1.42 dp/ms: the last 30% of the button sweep
    // is ~0.08 progress ≈ 16 ms of the 200 ms morph.
    expect(span).toBeGreaterThan(0.05)
    expect(span).toBeLessThan(0.15)
  })

  test('never leaves the button bare: opacity is positive until the island covers it', () => {
    for (const progress of EXPAND_STEPS) {
      const geometry = geometryAt(progress)
      const coverage = islandCoverageAt(progress)

      // While the own glass is fading the island already covers at least the
      // hold share of the button; whenever the island does not fully cover the
      // button (collapse sliver included) the own glass is still present.
      if (geometry.glassOpacity < 1)
        expect(coverage).toBeGreaterThanOrEqual(SEARCH_GLASS_HOLD_COVERAGE - 1e-9)
      if (coverage < 1) expect(geometry.glassOpacity).toBeGreaterThan(0)
    }
  })

  test('holds 1 through the collapse fade-in, then starts the moment a sliver appears', () => {
    // Collapse runs the same coverage curve in reverse: opacity rises from 0
    // only once coverage drops below 1 (first uncovered right sliver), reaches
    // full glass at the hold threshold and stays 1 afterwards.
    const nearFull = progressAtCoverage(0.99)
    const midFade = progressAtCoverage(0.85)
    const atHold = progressAtCoverage(SEARCH_GLASS_HOLD_COVERAGE)
    const collapsedSide = progressAtCoverage(0)

    expect(geometryAt(nearFull).glassOpacity).toBeGreaterThan(0)
    expect(geometryAt(nearFull).glassOpacity).toBeLessThan(0.1)
    const midCoverage = islandCoverageAt(midFade)
    expect(geometryAt(midFade).glassOpacity).toBeCloseTo(
      1 - (midCoverage - SEARCH_GLASS_HOLD_COVERAGE) / (1 - SEARCH_GLASS_HOLD_COVERAGE),
      6,
    )
    expect(geometryAt(midFade).glassOpacity).toBeLessThan(0.7)
    expect(geometryAt(atHold).glassOpacity).toBe(1)
    expect(geometryAt(collapsedSide).glassOpacity).toBe(1)
  })

  test('ramps continuously across the morph (no jump)', () => {
    let previous = geometryAt(1).glassOpacity

    for (const progress of EXPAND_STEPS.slice(1)) {
      const current = geometryAt(progress).glassOpacity

      expect(current).toBeLessThanOrEqual(previous)
      expect(previous - current).toBeLessThan(0.06)
      previous = current
    }
  })
})
