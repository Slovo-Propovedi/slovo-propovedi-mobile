import { createCtx } from '@reatom/framework'
import { isSearchFieldFocusedAtom, setSearchFieldFocused } from './model-searchField'

describe('setSearchFieldFocused', () => {
  test('writes the field focus flag', () => {
    const ctx = createCtx()

    expect(ctx.get(isSearchFieldFocusedAtom)).toBe(false)

    setSearchFieldFocused(ctx, true)
    expect(ctx.get(isSearchFieldFocusedAtom)).toBe(true)

    setSearchFieldFocused(ctx, false)
    expect(ctx.get(isSearchFieldFocusedAtom)).toBe(false)
  })
})
