import { getContainerOpacity, getMiniPlayerOpacity } from './getContainerOpacity'

// The sheet is binary: fully opaque for the whole gesture and invisible only at
// the exact collapsed rest. The mini pill stays mounted underneath on every
// state, so the sheet can hide on the UI-thread progress alone — without
// waiting for a React commit.
describe('player sheet opacity', () => {
  test('hides the sheet only at the exact collapsed rest', () => {
    expect(getContainerOpacity(0)).toBe(0)
  })

  test('keeps the sheet fully opaque for the whole expand/collapse flight', () => {
    expect(getContainerOpacity(0.0001)).toBe(1)
    expect(getContainerOpacity(0.5)).toBe(1)
    expect(getContainerOpacity(0.99)).toBe(1)
    expect(getContainerOpacity(1)).toBe(1)
  })
})

describe('mini pill opacity', () => {
  test('stays fully opaque at every progress', () => {
    expect(getMiniPlayerOpacity(0)).toBe(1)
    expect(getMiniPlayerOpacity(0.3)).toBe(1)
    expect(getMiniPlayerOpacity(0.6)).toBe(1)
    expect(getMiniPlayerOpacity(1)).toBe(1)
  })
})
