import { isOffsetNegligible } from './isOffsetNegligible'

describe('isOffsetNegligible', () => {
  test('treats near-top targets as negligible', () => {
    expect(isOffsetNegligible(0)).toBe(true)
    expect(isOffsetNegligible(2)).toBe(true)
    expect(isOffsetNegligible(3)).toBe(true)
    expect(isOffsetNegligible(4)).toBe(false)
  })
})
