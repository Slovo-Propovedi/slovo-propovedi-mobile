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

// The overlay layer reaches this far above the list so a tall chip can hang
// upward; its bottom edge sits inside the first row's top chrome, above the
// row's text/icon/label content (which starts at INDENTS.middle).
const CHIP_OVERHANG = 48
const CHIP_BOTTOM_INSET = 10

/**
 * Floating keyboard hint chip above the search list. It is an absolute overlay
 * with its bottom edge anchored inside the first row's top pill chrome, so the
 * chip floats in the gap above the list without covering row content and never
 * reserves layout space or moves the field and the feed. Visible on web while
 * keyboard modality is armed and keyboard focus sits inside the search list
 * (a suggestion, recent or result row): typing in the field shows nothing, and
 * pointer focus never shows it. The wording follows what the page renders.
 * @param root0 - Chip state.
 * @param root0.isListFocusWithin - Whether keyboard focus is inside the list region.
 * @param root0.query - Live query.
 * @param root0.scope - Selected search scope.
 * @param root0.showResults - Whether the results view is rendered.
 * @param root0.showSuggestions - Whether the suggestions block is visible.
 */
export const SearchHintsRow = ({
  isListFocusWithin,
  query,
  scope,
  showResults,
  showSuggestions,
}: {
  isListFocusWithin: boolean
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
  if (scope !== 'listen' || query.trim() === '' || !isListFocusWithin) return null

  const hasSuggestions =
    (showSuggestions && suggestions.length > 0) || (!showResults && history.length > 0)
  const hasResults = showResults
  const hints =
    hasSuggestions && hasResults
      ? SEARCH_SUGGESTION_AND_RESULT_HINTS
      : hasSuggestions || !hasResults
        ? SEARCH_SUGGESTION_HINTS
        : SEARCH_RESULT_HINTS

  return (
    <View pointerEvents='none' style={styles.overlay}>
      <KeyHintCapsule dense hints={hints} />
    </View>
  )
}

const styles = StyleSheet.create({
  overlay: {
    alignItems: 'center',
    height: CHIP_OVERHANG + CHIP_BOTTOM_INSET,
    justifyContent: 'flex-end',
    left: 0,
    paddingHorizontal: INDENTS.high,
    position: 'absolute',
    right: 0,
    top: -CHIP_OVERHANG,
    zIndex: 2,
  },
})
