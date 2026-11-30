import { action, atom } from '@reatom/framework'
import { searchQueryAtom } from 'features/sermon-search/@x/barMorph'
import { MIN_RESULTS_VIEW_LENGTH } from '../lib/searchThresholds'

// Bumped every time the search session is reset on leaving the search route.
// SearchTabScreen uses the value as a React key, so a return to the route
// remounts SearchScreen with fresh scope/group/page state — the same state a
// first visit starts with.
export const searchSessionNonceAtom = atom(0, 'searchSessionNonceAtom')

// The query the user committed with the keyboard's search key. The page derives
// its submitted pose by comparing it with the live query, so editing or clearing
// the field un-submits without any sync effect.
export const submittedSearchQueryAtom = atom<null | string>(null, 'submittedSearchQueryAtom')

/**
 * Commits the live query as the submitted one. A query shorter than the results
 * threshold is not committable: the page keeps its previous pose and only the
 * keyboard is dismissed by the caller.
 * @param ctx - Reatom context of the calling component.
 * @returns Whether the query was committed.
 */
export const submitSearchQuery = action(ctx => {
  const query = ctx.get(searchQueryAtom)
  if (query.trim().length < MIN_RESULTS_VIEW_LENGTH) return false

  submittedSearchQueryAtom(ctx, query)

  return true
}, 'submitSearchQuery')
