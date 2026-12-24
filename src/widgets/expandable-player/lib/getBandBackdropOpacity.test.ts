import { getBandBackdropOpacity } from './getBandBackdropOpacity'

const PIN_OFFSET = 96

describe('getBandBackdropOpacity', () => {
  test('keeps the band copy invisible while the header sits in flow', () => {
    expect(getBandBackdropOpacity(0, PIN_OFFSET)).toBe(0)
    expect(getBandBackdropOpacity(PIN_OFFSET - 1, PIN_OFFSET)).toBe(0)
  })

  test('never shows the misaligned copy ahead of the pin', () => {
    // A pre-pin ramp painted the copy while the cell was still in flow, where
    // the copy is shifted off the real backdrop; when it falls back to the
    // theme surface that flash reads as a solid slab behind the header. Only
    // the aligned pinned frame may ever be visible.
    expect(getBandBackdropOpacity(PIN_OFFSET - 6, PIN_OFFSET)).toBe(0)
  })

  test('makes the copy fully opaque exactly at the pin offset', () => {
    expect(getBandBackdropOpacity(PIN_OFFSET, PIN_OFFSET)).toBe(1)
  })

  test('keeps the copy opaque once the header is pinned', () => {
    expect(getBandBackdropOpacity(PIN_OFFSET + 400, PIN_OFFSET)).toBe(1)
  })
})
