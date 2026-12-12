import { getTopEdgeRowOpacity } from './getTopEdgeRowOpacity'

const BAND_BOTTOM = 56
const FADE = 48
// One row's content top plus its distance from the band, kept in content coords.
const ROW_TOP = 400

describe('getTopEdgeRowOpacity', () => {
  test('keeps a row fully opaque a full fade zone below the band', () => {
    const scrollY = ROW_TOP - (BAND_BOTTOM + FADE)

    expect(getTopEdgeRowOpacity(ROW_TOP, scrollY, BAND_BOTTOM, FADE)).toBe(1)
  })

  test('ramps the opacity linearly across the fade zone', () => {
    const scrollY = ROW_TOP - (BAND_BOTTOM + FADE / 2)

    expect(getTopEdgeRowOpacity(ROW_TOP, scrollY, BAND_BOTTOM, FADE)).toBe(0.5)
  })

  test('hides the row completely at the band bottom edge', () => {
    const scrollY = ROW_TOP - BAND_BOTTOM

    expect(getTopEdgeRowOpacity(ROW_TOP, scrollY, BAND_BOTTOM, FADE)).toBe(0)
  })

  test('keeps rows invisible once they are inside the band', () => {
    const scrollY = ROW_TOP + 10

    expect(getTopEdgeRowOpacity(ROW_TOP, scrollY, BAND_BOTTOM, FADE)).toBe(0)
  })

  test('does not fade anything when the zone is disabled', () => {
    expect(getTopEdgeRowOpacity(ROW_TOP, ROW_TOP, BAND_BOTTOM, 0)).toBe(1)
  })
})
