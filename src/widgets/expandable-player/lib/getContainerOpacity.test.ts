import { getContainerOpacity, getMiniPlayerOpacity } from './getContainerOpacity'

// The sheet is binary: fully opaque for the whole gesture and invisible only at
// the exact collapsed rest. The pill underneath is always opaque, so it shows
// the instant the sheet hides and no frame has both layers semi-transparent.
describe('player sheet opacity while the mini layer is unmounted (expand)', () => {
  test('keeps the sheet solid at the tap/flick flip frame', () => {
    expect(getContainerOpacity(0, false)).toBe(1)
  })

  test('keeps the sheet solid on every expand frame', () => {
    expect(getContainerOpacity(0.5, false)).toBe(1)
    expect(getContainerOpacity(1, false)).toBe(1)
  })
})

describe('player sheet opacity while the mini layer is mounted (collapse)', () => {
  test('hides the sheet only at the exact collapsed rest', () => {
    expect(getContainerOpacity(0, true)).toBe(0)
  })

  test('keeps the sheet fully opaque for the whole collapse', () => {
    expect(getContainerOpacity(0.0001, true)).toBe(1)
    expect(getContainerOpacity(0.5, true)).toBe(1)
    expect(getContainerOpacity(0.99, true)).toBe(1)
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
