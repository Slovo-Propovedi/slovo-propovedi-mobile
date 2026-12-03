import { isValidHexColor, normalizeHexColor } from './colorValidation'

describe('isValidHexColor', () => {
  test('accepts six-digit hex colors with a leading hash', () => {
    expect(isValidHexColor('#f16031')).toBe(true)
    expect(isValidHexColor('#FFFFFF')).toBe(true)
  })

  test('rejects shorthand, missing hash and non-hex characters', () => {
    expect(isValidHexColor('#fff')).toBe(false)
    expect(isValidHexColor('f16031')).toBe(false)
    expect(isValidHexColor('#gggggg')).toBe(false)
  })
})

describe('normalizeHexColor', () => {
  test('lowercases a valid color', () => {
    expect(normalizeHexColor('#AABBCC')).toBe('#aabbcc')
  })

  test('returns invalid input untouched', () => {
    expect(normalizeHexColor('не цвет')).toBe('не цвет')
  })
})
