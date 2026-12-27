import { getGlassCrossfadeOpacity, GLASS_FLIGHT_CROSSFADE_MS } from './getGlassCrossfadeOpacity'
import { getGlassFlightState } from './getGlassFlightState'

const at = (
  progress: number,
  settledExpanded: boolean,
  restCommittedExpanded = settledExpanded,
  gestureActive = false,
) => getGlassFlightState(progress, gestureActive, settledExpanded, restCommittedExpanded)

describe('getGlassFlightState', () => {
  test('rests the blur glass only when progress and settled state agree at a rest end', () => {
    expect(at(0, false)).toBe('rest')
    expect(at(1, true)).toBe('rest')
  })

  test('switches to the flight glass for any interior progress', () => {
    expect(at(0.05, false)).toBe('flight')
    expect(at(0.5, false)).toBe('flight')
    expect(at(0.5, true)).toBe('flight')
  })

  test('stays in flight while a drag owns the flight even at a rest endpoint', () => {
    expect(at(0, false, false, true)).toBe('flight')
    expect(at(1, true, true, true)).toBe('flight')
  })

  test('stays in flight while the settle commit still lags the reached endpoint', () => {
    // Expand reached p=1 but `settledExpanded` has not flipped true yet.
    expect(at(1, false)).toBe('flight')
    // Collapse reached p=0 but `settledExpanded` has not flipped false yet.
    expect(at(0, true)).toBe('flight')
  })

  test('returns to rest after the settle commit flips the settled state', () => {
    expect(at(1, true)).toBe('rest')
    expect(at(0, false)).toBe('rest')
  })

  test('holds flight glass until the committed resting layout matches the settled target', () => {
    // Collapse: settled flag flipped false, but resting styles are still the
    // expanded fullscreen layout — handing over to blur here paints a veil.
    expect(at(0, false, true)).toBe('flight')
    expect(at(0, false, false)).toBe('rest')
    // Expand: settled flag flipped true, but resting styles are still the
    // collapsed pill layout — blur must not cover the expanding sheet.
    expect(at(1, true, false)).toBe('flight')
    expect(at(1, true, true)).toBe('rest')
  })
})

describe('glass crossfade opacity', () => {
  test('maps the flight mix linearly and clamps out-of-range values', () => {
    expect(getGlassCrossfadeOpacity(0)).toBe(0)
    expect(getGlassCrossfadeOpacity(0.25)).toBe(0.25)
    expect(getGlassCrossfadeOpacity(0.5)).toBe(0.5)
    expect(getGlassCrossfadeOpacity(1)).toBe(1)
    expect(getGlassCrossfadeOpacity(-1)).toBe(0)
    expect(getGlassCrossfadeOpacity(2)).toBe(1)
  })

  test('keeps the boundary crossfade smooth across several 60fps frames', () => {
    expect(GLASS_FLIGHT_CROSSFADE_MS).toBeGreaterThanOrEqual(80)
    expect(GLASS_FLIGHT_CROSSFADE_MS).toBeLessThanOrEqual(120)
  })
})

describe('glass flight state under rapid cycling', () => {
  test('keeps the flight glass while the settled SV flips ahead of progress normalization', () => {
    // Expand settle: the settled flag flips before progress is normalized.
    expect(at(0.999, true, true)).toBe('flight')
    expect(at(1, true, true)).toBe('rest')
    // Collapse settle: the settled flag flips before progress reaches 0.
    expect(at(0.001, false, false)).toBe('flight')
    expect(at(0, false, false)).toBe('rest')
  })

  test('never classifies an interior tick or a lagging settle as rest', () => {
    const sweep = [
      [0, false, false],
      [0.5, false, false],
      [1, false, false],
      [1, true, false],
      [1, true, true],
      [0.5, true, true],
      [0.001, true, true],
      [0, true, true],
      [0, false, true],
      [0, false, false],
    ] as const

    for (const [progress, settledExpanded, restCommittedExpanded] of sweep) {
      const atSettledEndpoint =
        (progress === 0 && !settledExpanded) || (progress === 1 && settledExpanded)
      const layoutCommitted = settledExpanded === restCommittedExpanded
      const expected =
        atSettledEndpoint && layoutCommitted && (progress === 0 || progress === 1)
          ? 'rest'
          : 'flight'

      expect(at(progress, settledExpanded, restCommittedExpanded)).toBe(expected)
      expect(at(progress, settledExpanded, restCommittedExpanded, true)).toBe('flight')
    }
  })

  test('a stale settled flag at an endpoint would misclassify the glass (race model)', () => {
    // Actual settled-expanded state true, stale captured flag false.
    expect(at(1, false, true)).toBe('flight')
    expect(at(1, true, true)).toBe('rest')
    // Actual settled-collapsed state false, stale captured flag true.
    expect(at(0, true, false)).toBe('flight')
    expect(at(0, false, false)).toBe('rest')
  })
})
