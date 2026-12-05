import { type Suggestion } from '../lib/suggestions'
import { useSearchSuggestions } from '../lib/useSearchSuggestions'
import { SearchSuggestionsList } from './SearchSuggestionsList'
import { SearchSuggestionsPopup } from './SearchSuggestionsPopup'

/**
 * Renders the query's suggestions as the legacy floating dropdown or as an
 * in-flow list under the page field.
 * @param props - Props of the suggestion surface.
 * @param props.onSelect - Receives the tapped suggestion; navigation is the caller's job.
 * @param props.query - The raw input text.
 * @param props.variant - `popup` floats above the retired bottom pill, `list` flows in the page.
 */
export const SearchSuggestions = ({
  onSelect,
  query,
  variant = 'popup',
}: {
  onSelect: (suggestion: Suggestion) => void
  query: string
  variant?: 'list' | 'popup'
}) => {
  const suggestions = useSearchSuggestions(query)

  if (suggestions.length === 0) return null

  const SuggestionList = variant === 'list' ? SearchSuggestionsList : SearchSuggestionsPopup

  return <SuggestionList onSelect={onSelect} suggestions={suggestions} />
}
