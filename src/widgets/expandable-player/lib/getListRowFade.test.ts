import { getListRowFade } from './getListRowFade'

// Matches the real inline queue geometry: a row stride of 74 px, a comfortable
// fade band and a typical fullscreen list viewport.
const STRIDE = 74
const FADE_ZONE = 80
const VIEWPORT = 600

const fadeAt = (
  rowOffset: number,
  scrollY: number,
  extra?: { fadeZone: number; viewport: number },
) =>
  getListRowFade(
    rowOffset,
    scrollY,
    extra?.viewport ?? VIEWPORT,
    extra?.fadeZone ?? FADE_ZONE,
    STRIDE,
  )

describe('getListRowFade', () => {
  test('keeps a row fully opaque while its bottom sits above the fade zone', () => {
    // Row 0 bottom is at 74 px, far above the zone top (600 - 80 = 520).
    expect(fadeAt(0, 0)).toBe(1)
    // Row 6 bottom at 518 px is still inside the opaque area.
    expect(fadeAt(STRIDE * 6, 0)).toBe(1)
  })

  test('interpolates 1 -> 0 across the zone, half alpha at its midpoint', () => {
    // Row 8 spans [592, 666]. Scrolling 106 px puts its bottom at 560 px,
    // exactly the zone midpoint (520 + 40).
    expect(fadeAt(STRIDE * 8, 106)).toBeCloseTo(0.5, 5)
    // Bottom at 540 px is a quarter into the zone: (600 - 540) / 80 = 0.75.
    expect(fadeAt(STRIDE * 8, 126)).toBeCloseTo(0.75, 5)
  })

  test('reaches zero as the row bottom touches the list bottom edge', () => {
    // Bottom at exactly 600 px.
    expect(fadeAt(STRIDE * 8, 66)).toBe(0)
    // Bottom past the edge.
    expect(fadeAt(STRIDE * 8, 0)).toBe(0)
  })

  test('clamps overscrolled rows above the zone to fully opaque', () => {
    // A row scrolled well above the viewport keeps its bottom above 520 px.
    expect(fadeAt(STRIDE * 8, 300)).toBe(1)
    expect(fadeAt(0, -400)).toBe(1)
  })

  test('uses the row stride to place the row bottom', () => {
    // Same offset and scroll: a zero stride leaves the bottom above the zone.
    expect(getListRowFade(STRIDE * 8, 200, VIEWPORT, FADE_ZONE, 0)).toBe(1)
    expect(getListRowFade(STRIDE * 8, 200, VIEWPORT, FADE_ZONE, STRIDE)).toBe(1)
    // The stride shifts the bottom by 74 px, i.e. 74 / 80 of the zone.
    expect(getListRowFade(STRIDE * 8, 66, VIEWPORT, FADE_ZONE, STRIDE)).toBe(0)
    expect(getListRowFade(STRIDE * 8, 66, VIEWPORT, FADE_ZONE, 0)).toBeCloseTo(74 / FADE_ZONE, 5)
  })

  test('stays fully opaque before the viewport or zone is measured', () => {
    expect(fadeAt(STRIDE * 8, 0, { fadeZone: FADE_ZONE, viewport: 0 })).toBe(1)
    expect(fadeAt(STRIDE * 8, 0, { fadeZone: 0, viewport: VIEWPORT })).toBe(1)
  })
})
