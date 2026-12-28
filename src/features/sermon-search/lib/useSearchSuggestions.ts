import { useAtom } from '@reatom/npm-react'
import { useMemo } from 'react'
import { distinctValuesAtom } from '../model-distinctValues'
import { getSuggestions, type Suggestion } from './suggestions'

const MAX_SUGGESTIONS = 8

/**
 * Matches the typed query against the already loaded artists and books.
 * Loading stays with `useDistinctValuesOnOpen`: this hook only reads the atom.
 * @param query - The raw input text.
 */
export const useSearchSuggestions = (query: string): Suggestion[] => {
  const [distinctValues] = useAtom(distinctValuesAtom)

  return useMemo(() => {
    if (!distinctValues) return []

    return getSuggestions(distinctValues.preachers, distinctValues.books, query, MAX_SUGGESTIONS)
  }, [distinctValues, query])
}
