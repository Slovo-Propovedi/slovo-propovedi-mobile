import { createCtx } from '@reatom/framework'
import { searchQueryAtom } from 'features/sermon-search/@x/barMorph'
import { submitSearchQuery, submittedSearchQueryAtom } from './searchSession'

describe('submitSearchQuery', () => {
  test('stores the raw query once it reaches the results threshold', () => {
    const ctx = createCtx()
    searchQueryAtom(ctx, '  вера ')

    expect(submitSearchQuery(ctx)).toBe(true)
    expect(ctx.get(submittedSearchQueryAtom)).toBe('  вера ')
  })

  test('ignores a query below the results threshold', () => {
    const ctx = createCtx()
    searchQueryAtom(ctx, ' ве ')

    expect(submitSearchQuery(ctx)).toBe(false)
    expect(ctx.get(submittedSearchQueryAtom)).toBeNull()
  })

  test('keeps the previous submission when a short query is submitted', () => {
    const ctx = createCtx()
    searchQueryAtom(ctx, 'вера')
    submitSearchQuery(ctx)
    searchQueryAtom(ctx, 'ве')

    expect(submitSearchQuery(ctx)).toBe(false)
    expect(ctx.get(submittedSearchQueryAtom)).toBe('вера')
  })
})
