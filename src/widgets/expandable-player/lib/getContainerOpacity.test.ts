import { getContainerOpacity } from './getContainerOpacity'

// The sheet is binary: fully opaque for the whole gesture and invisible only at
// the exact collapsed rest. The container glass substrate and the pill content
// stay mounted; the sheet's content layers hide on the UI-thread progress alone
// — without waiting for a React commit.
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
