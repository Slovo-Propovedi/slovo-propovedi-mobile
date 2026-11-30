import { useAction } from '@reatom/npm-react'
import { SearchSuggestions, typeSearchInput } from 'features/sermon-search'

/**
 * The in-flow suggestion list under the page field. Selecting a suggestion only
 * fills the query: navigation stays with the results, the field keeps focus and
 * the keyboard stays up.
 * @param root0 - Suggestion block props.
 * @param root0.query - The live query the suggestions match against.
 * @returns The in-flow suggestion list.
 */
export const SearchSuggestionsBlock = ({ query }: { query: string }) => {
  const typeQuery = useAction(typeSearchInput)

  return (
    <SearchSuggestions
      query={query}
      variant='list'
      onSelect={suggestion => typeQuery(suggestion.value)}
    />
  )
}
