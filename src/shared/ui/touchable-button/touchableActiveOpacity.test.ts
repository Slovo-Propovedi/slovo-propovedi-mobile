import { resolveTouchableActiveOpacity } from './touchableActiveOpacity'

describe('resolveTouchableActiveOpacity', () => {
  test('keeps full opacity on TV even when a press opacity is configured', () => {
    expect(resolveTouchableActiveOpacity(true, 0.2)).toBe(1)
    expect(resolveTouchableActiveOpacity(true)).toBe(1)
  })

  test('keeps the press opacity off TV', () => {
    expect(resolveTouchableActiveOpacity(false, 0.2)).toBe(0.2)
    expect(resolveTouchableActiveOpacity(false)).toBeUndefined()
  })
})
