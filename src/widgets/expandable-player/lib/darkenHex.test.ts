import { darkenHex } from './darkenHex'

describe('darkenHex', () => {
  test('darkens a six-digit hex by the default factor', () => {
    expect(darkenHex('#445566')).toBe('#33404d')
  })

  test('expands a three-digit hex before darkening', () => {
    expect(darkenHex('#abc')).toBe('#808c99')
  })

  test('falls back to a readable dark color for non-conforming input', () => {
    expect(darkenHex('rgba(0, 0, 0, 0.5)')).toBe('#1c1c1c')
    expect(darkenHex('not-a-color')).toBe('#1c1c1c')
    expect(darkenHex('#abcd')).toBe('#1c1c1c')
  })
})
