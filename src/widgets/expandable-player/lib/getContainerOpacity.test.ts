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

// The pill shell fades out over the same early window as its own content, so
// it is opaque at rest (byte-identical pill) and cannot linger as a ghost
// under the growing sheet once the flight starts.
describe('mini pill shell opacity', () => {
  test('stays fully opaque at the collapsed rest', () => {
    expect(getMiniPlayerOpacity(0)).toBe(1)
    expect(getMiniPlayerOpacity(-0.2)).toBe(1)
  })

  test('fades out with the pill content over the early window and stays hidden', () => {
    expect(getMiniPlayerOpacity(0.075)).toBeCloseTo(0.5, 10)
    expect(getMiniPlayerOpacity(0.15)).toBe(0)
    expect(getMiniPlayerOpacity(0.3)).toBe(0)
    expect(getMiniPlayerOpacity(0.6)).toBe(0)
    expect(getMiniPlayerOpacity(1)).toBe(0)
  })
})
