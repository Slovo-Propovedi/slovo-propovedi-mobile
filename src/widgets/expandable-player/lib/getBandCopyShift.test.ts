import { getBandCopyShift } from './getBandCopyShift'
import { getQueueFlightOffset } from './queueFlightOffset'

const PIN_OFFSET = 96
const PAGE_HEIGHT = 480

const offsetFor = ({
  morphQ = 1,
  pageHeight = PAGE_HEIGHT,
  pagerProgress = 0,
  reducedMotion = false,
  scrollY = 0,
}: {
  morphQ?: number
  pageHeight?: number
  pagerProgress?: number
  reducedMotion?: boolean
  scrollY?: number
} = {}) =>
  getQueueFlightOffset({ expandP: 1, morphQ, pageHeight, pagerProgress, reducedMotion, scrollY })

describe('getBandCopyShift', () => {
  test('shifts the copy up on the window while the header sits in flow', () => {
    expect(getBandCopyShift(offsetFor({ scrollY: 0 }), PIN_OFFSET)).toBe(-96)
    expect(getBandCopyShift(offsetFor({ scrollY: 48 }), PIN_OFFSET)).toBe(-48)
    expect(getBandCopyShift(offsetFor({ scrollY: PIN_OFFSET - 12 }), PIN_OFFSET)).toBe(-12)
  })

  test('keeps the copy aligned through the pull-down overscroll', () => {
    expect(getBandCopyShift(offsetFor({ scrollY: -20 }), PIN_OFFSET)).toBe(-116)
  })

  test('leaves the copy on its static frame once the header pins', () => {
    expect(getBandCopyShift(offsetFor({ scrollY: PIN_OFFSET }), PIN_OFFSET)).toBe(0)
    expect(getBandCopyShift(offsetFor({ scrollY: PIN_OFFSET + 150 }), PIN_OFFSET)).toBe(0)
  })

  test('cancels the in-flow misalignment at every offset', () => {
    for (const scrollY of [-20, 0, 24, 48, 84, 95]) {
      const screenTop = PIN_OFFSET - scrollY

      expect(screenTop + getBandCopyShift(offsetFor({ scrollY }), PIN_OFFSET)).toBe(0)
    }
  })

  test('subtracts the band enter offset from the same composite source', () => {
    // The enter window mid-point is morphQ 0.7 (opacity 0.5, translateY 12).
    const midEnter = offsetFor({ morphQ: 0.7 })

    expect(midEnter.enterY).toBeCloseTo(12, 10)
    expect(getBandCopyShift(midEnter, PIN_OFFSET)).toBeCloseTo(-96 - 12, 10)
  })

  test('cancels the pager column travel so the copy stays on the window', () => {
    expect(getBandCopyShift(offsetFor({ pagerProgress: 0.5 }), PIN_OFFSET)).toBe(-96 - 240)
    expect(getBandCopyShift(offsetFor({ pagerProgress: 1 }), PIN_OFFSET)).toBe(-96 - PAGE_HEIGHT)
    expect(getBandCopyShift(offsetFor({ pagerProgress: 0.5, scrollY: 120 }), PIN_OFFSET)).toBe(-240)
  })

  test('keeps the pinned copy on the window while enter and pager translate the cell', () => {
    const pinned = offsetFor({ pagerProgress: 0.5, scrollY: PIN_OFFSET + 150 })

    expect(getBandCopyShift(pinned, PIN_OFFSET)).toBeCloseTo(-240, 10)
  })
})
