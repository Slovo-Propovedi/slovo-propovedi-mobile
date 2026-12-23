import { type ListFocusGate } from 'shared/lib/list-navigation'
import { type Suggestion } from '../lib/suggestions'
import { useSearchSuggestions } from '../lib/useSearchSuggestions'
import { SearchSuggestionsList } from './SearchSuggestionsList'
import { SearchSuggestionsPopup } from './SearchSuggestionsPopup'

/**
 * Renders the query's suggestions as the legacy floating dropdown or as an
 * in-flow list under the page field.
 * @param props - Props of the suggestion surface.
 * @param props.getRowFocus - Optional roving gate factory by suggestion row index.
 * @param props.onSelect - Receives the tapped suggestion; navigation is the caller's job.
 * @param props.query - The raw input text.
 * @param props.rowGutter - Horizontal gutter matching the results rows (list variant).
 * @param props.variant - `popup` floats above the retired bottom pill, `list` flows in the page.
 */
export const SearchSuggestions = ({
  getRowFocus,
  onSelect,
  query,
  rowGutter,
  variant = 'popup',
}: {
  getRowFocus?: (index: number) => ListFocusGate | undefined
  onSelect: (suggestion: Suggestion) => void
  query: string
  rowGutter?: number
  variant?: 'list' | 'popup'
}) => {
  const suggestions = useSearchSuggestions(query)

  if (suggestions.length === 0) return null

  return variant === 'list' ? (
    <SearchSuggestionsList
      onSelect={onSelect}
      rowGutter={rowGutter}
      getRowFocus={getRowFocus}
      suggestions={suggestions}
    />
  ) : (
    <SearchSuggestionsPopup onSelect={onSelect} suggestions={suggestions} />
  )
}
