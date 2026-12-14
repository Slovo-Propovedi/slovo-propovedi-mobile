import { getIsWideLayoutSync } from './getIsWideLayoutSync'

describe('getIsWideLayoutSync', () => {
  test('tablet-class dimensions are wide', () => {
    expect(getIsWideLayoutSync(744, 1136)).toBe(true)
  })

  test('a phone-class shortest side keeps the compact layout', () => {
    expect(getIsWideLayoutSync(960, 540)).toBe(false)
  })

  test('forceWide overrides a phone-class window (TV panels)', () => {
    expect(getIsWideLayoutSync(960, 540, true)).toBe(true)
  })
})
