import { useCtx } from '@reatom/npm-react'
import { useEffect } from 'react'
import { submittedSearchQueryAtom } from '../model/searchSession'

/**
 * Drops the committed query as soon as the live field is cleared. Without it a
 * retyped query that equals the old submission would replay the submitted pose
 * (category tabs) without a new submit.
 * @param query - The live query the page renders.
 */
export const useResetSubmittedOnEmptyQuery = (query: string) => {
  const ctx = useCtx()

  useEffect(() => {
    if (query.trim() !== '') return

    submittedSearchQueryAtom(ctx, null)
  }, [query, ctx])
}
