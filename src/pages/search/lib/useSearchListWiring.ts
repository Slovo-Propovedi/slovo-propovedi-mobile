import { useCallback } from 'react'
import { useSearchSuggestions } from 'features/sermon-search'
import { useWebFocusWithin } from 'shared/lib/focus-visibility'
import { type ListFocusGate } from 'shared/lib/list-navigation'
import { type PagedSearch } from './pagedGroup'
import { type SearchGroup } from './searchGroup'
import { useSearchListFocus } from './useSearchListFocus'

// Focus-within gate of the unified search list: any roving stop of the
// suggestions, recents or results ribbon carries the data marker.
const LIST_FOCUS_SELECTOR = '[data-testid="search-list-region"] [data-list-focus-stop]'
const SERMON_STOPS_PER_ROW = 3
const SINGLE_STOP_PER_ROW = 1
const HIDDEN_SUGGESTION_FOCUS: ListFocusGate = {
  highlighted: false,
  native: { focusable: false },
  tabIndex: -1,
}

const resultCount = (group: SearchGroup, paged: PagedSearch) =>
  group === 'sermons'
    ? paged.sermons.items.length
    : group === 'playlists'
      ? paged.playlists.items.length
      : paged.preachers.items.length

/**
 * Page-level wiring of the unified search list: one roving ribbon over the
 * visible suggestion rows and the active group's result rows, plus the hint
 * chip's focus-within gate.
 * @param params - Page pose and content state.
 * @param params.isListenScope - Whether the listen scope owns the content.
 * @param params.group - Active result group.
 * @param params.paged - Paginated results state.
 * @param params.query - Live query.
 * @param params.showResults - Whether the results view is rendered.
 * @param params.showSuggestions - Whether the suggestions are expanded.
 */
export const useSearchListWiring = ({
  group,
  isListenScope,
  paged,
  query,
  showResults,
  showSuggestions,
}: {
  group: SearchGroup
  isListenScope: boolean
  paged: PagedSearch
  query: string
  showResults: boolean
  showSuggestions: boolean
}) => {
  const suggestions = useSearchSuggestions(query)
  const suggestionCount = showSuggestions ? suggestions.length : 0
  const resultStopsPerRow = group === 'sermons' ? SERMON_STOPS_PER_ROW : SINGLE_STOP_PER_ROW
  const resultRowCount = !showResults || !isListenScope ? 0 : resultCount(group, paged)
  const { containerProps, getRowFocus, listFocusModel, listViewport, resultFocus } =
    useSearchListFocus({ resultRowCount, resultStopsPerRow, suggestionCount })
  const getSuggestionRowFocus = useCallback(
    (index: number) => (showSuggestions ? getRowFocus(index) : HIDDEN_SUGGESTION_FOCUS),
    [getRowFocus, showSuggestions],
  )
  const isListFocusWithin = useWebFocusWithin(LIST_FOCUS_SELECTOR)

  return {
    containerProps,
    getSuggestionRowFocus,
    isListFocusWithin,
    listFocusModel,
    listViewport,
    resultFocus,
  }
}
