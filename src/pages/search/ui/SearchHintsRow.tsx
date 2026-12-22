import { useAtom } from '@reatom/npm-react'
import { Platform, StyleSheet, View } from 'react-native'
import { useSearchSuggestions } from 'features/sermon-search'
import { isPlayerExpandedAtom } from 'entities/player/@x/sheet'
import { searchHistoryAtom } from 'entities/search-history'
import { useIsKeyboardFocus } from 'shared/lib/focus-visibility'
import {
  KeyHintCapsule,
  SEARCH_RESULT_HINTS,
  SEARCH_SUGGESTION_AND_RESULT_HINTS,
  SEARCH_SUGGESTION_HINTS,
} from 'shared/ui'
import { INDENTS } from 'shared/ui/theme'
import { type SearchScope } from './searchScopeLabels'

/**
 * Static in-flow keyboard hints row above the search content. Visible on web
 * while keyboard modality is armed and the query has content to navigate:
 * suggestions/recents, results, or both. The wording follows what the page
 * currently renders, and the row is not tied to list focus — after a submitted
 * search it stays pinned above the results until the query is cleared/edited.
 * @param root0 - Page content state.
 * @param root0.query - Live query.
 * @param root0.scope - Selected search scope.
 * @param root0.showResults - Whether the results view is rendered.
 * @param root0.isSubmitted - Whether the submitted pose is active (pinned row).
 * @param root0.isListFocusWithin - Whether focus sits inside the unified search list.
 * @param root0.showSuggestions - Whether the suggestions block is visible.
 */
export const SearchHintsRow = ({
  isListFocusWithin,
  isSubmitted,
  query,
  scope,
  showResults,
  showSuggestions,
}: {
  isListFocusWithin: boolean
  isSubmitted: boolean
  query: string
  scope: SearchScope
  showResults: boolean
  showSuggestions: boolean
}) => {
  const isKeyboardFocus = useIsKeyboardFocus()
  const [isPlayerExpanded] = useAtom(isPlayerExpandedAtom)
  const [history] = useAtom(searchHistoryAtom)
  const suggestions = useSearchSuggestions(query)

  if (Platform.OS !== 'web' || !isKeyboardFocus || isPlayerExpanded) return null
  if (scope !== 'listen' || query.trim() === '') return null

  const hasSuggestions =
    (showSuggestions && suggestions.length > 0) || (!showResults && history.length > 0)
  const hasResults = showResults
  if (!hasSuggestions && !hasResults) return null
  // Pre-submit the chip follows the group-member focus rule; the submitted
  // pose keeps the pinned row above the results regardless of focus.
  if (!isSubmitted && !isListFocusWithin) return null

  const hints =
    hasSuggestions && hasResults
      ? SEARCH_SUGGESTION_AND_RESULT_HINTS
      : hasSuggestions
        ? SEARCH_SUGGESTION_HINTS
        : SEARCH_RESULT_HINTS

  return (
    <View style={styles.row} pointerEvents='none'>
      <KeyHintCapsule hints={hints} />
    </View>
  )
}

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    paddingHorizontal: INDENTS.high,
    paddingVertical: INDENTS.low,
  },
})
