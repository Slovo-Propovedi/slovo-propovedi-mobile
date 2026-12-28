import { getBandCopyShift } from './getBandCopyShift'

const PIN_OFFSET = 96

describe('getBandCopyShift', () => {
  test('shifts the copy up on the window while the header sits in flow', () => {
    expect(getBandCopyShift(0, PIN_OFFSET)).toBe(-96)
    expect(getBandCopyShift(48, PIN_OFFSET)).toBe(-48)
    expect(getBandCopyShift(PIN_OFFSET - 12, PIN_OFFSET)).toBe(-12)
  })

  test('keeps the copy aligned through the pull-down overscroll', () => {
    expect(getBandCopyShift(-20, PIN_OFFSET)).toBe(-116)
  })

  test('leaves the copy on its static frame once the header pins', () => {
    expect(getBandCopyShift(PIN_OFFSET, PIN_OFFSET)).toBe(0)
    expect(getBandCopyShift(PIN_OFFSET + 150, PIN_OFFSET)).toBe(0)
  })

  test('cancels the in-flow misalignment at every offset', () => {
    // The cell in flow sits (pin - scrollY) px lower than the pinned origin, so
    // the static copy frame lands that far below the window; the shift must
    // bring it back exactly onto the window.
    for (const scrollY of [-20, 0, 24, 48, 84, 95]) {
      const screenTop = PIN_OFFSET - scrollY
      expect(screenTop + getBandCopyShift(scrollY, PIN_OFFSET)).toBe(0)
    }
  })

  test('subtracts the enter offset so the copy stays on the window during the morph', () => {
    expect(getBandCopyShift(0, PIN_OFFSET, 24)).toBe(-120)
    expect(getBandCopyShift(48, PIN_OFFSET, 12)).toBe(-60)
    expect(getBandCopyShift(PIN_OFFSET, PIN_OFFSET, 24)).toBe(-24)
  })

  test('cancels the in-flow and enter misalignment together at every offset', () => {
    for (const scrollY of [-20, 0, 24, 48, 84, 95])
      for (const enterOffset of [0, 12, 24]) {
        const screenTop = PIN_OFFSET - scrollY + enterOffset

        expect(screenTop + getBandCopyShift(scrollY, PIN_OFFSET, enterOffset)).toBe(0)
      }
  })

  test('keeps the pinned copy on the window while the band enter pose is translated', () => {
    expect(getBandCopyShift(PIN_OFFSET + 150, PIN_OFFSET)).toBe(0)
    for (const enterOffset of [12, 24])
      expect(getBandCopyShift(PIN_OFFSET + 150, PIN_OFFSET, enterOffset)).toBe(-enterOffset)
  })
})
