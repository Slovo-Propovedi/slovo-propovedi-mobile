import { darkenHex } from './darkenHex'

describe('darkenHex', () => {
  test('darkens a six-digit hex by the default factor', () => {
    expect(darkenHex('#445566')).toBe('#33404d')
  })

  test('expands a three-digit hex before darkening', () => {
    expect(darkenHex('#abc')).toBe('#808c99')
  })

  test('returns non-hex input unchanged', () => {
    expect(darkenHex('rgba(0, 0, 0, 0.5)')).toBe('rgba(0, 0, 0, 0.5)')
    expect(darkenHex('not-a-color')).toBe('not-a-color')
  })
})
