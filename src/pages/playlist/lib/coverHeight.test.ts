import { getCoverHeight } from './coverHeight'

describe('getCoverHeight', () => {
  test('uses 65% of the visible height on a tv viewport', () => {
    expect(getCoverHeight(540, 0, 0)).toBeCloseTo(351)
  })

  test('caps the cover at the 600 dp ceiling', () => {
    expect(getCoverHeight(1080, 0, 0)).toBe(600)
  })

  test('subtracts the safe-area bars from the visible height', () => {
    expect(getCoverHeight(800, 47, 34)).toBeCloseTo((800 - 47 - 34) * 0.65)
  })

  test('treats non-finite viewport or inset values as zero', () => {
    expect(getCoverHeight(Number.NaN, 0, 0)).toBe(0)
    expect(getCoverHeight(540, Number.NaN, 0)).toBeCloseTo(540 * 0.65)
    expect(getCoverHeight(540, 0, Number.POSITIVE_INFINITY)).toBeCloseTo(540 * 0.65)
  })

  test('never returns a negative height when the bars exceed the viewport', () => {
    expect(getCoverHeight(540, 400, 400)).toBe(0)
  })
})
