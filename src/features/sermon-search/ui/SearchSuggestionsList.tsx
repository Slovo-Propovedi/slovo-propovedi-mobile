import { Fragment } from 'react'
import { ScrollView, StyleSheet } from 'react-native'
import { type ListFocusGate } from 'shared/lib/list-navigation'
import { type Suggestion } from '../lib/suggestions'
import { SearchSuggestionListRow } from './SearchSuggestionListRow'
import { SearchSuggestionSeparator } from './SearchSuggestionSeparator'

const LIST_MAX_HEIGHT = 240

/**
 * Flat, in-flow suggestion list rendered under the page's search field.
 * @param props - Props of the list.
 * @param props.getRowFocus - Optional roving gate factory by row index.
 * @param props.onSelect - Receives the tapped suggestion.
 * @param props.suggestions - Already matched suggestions to render.
 */
export const SearchSuggestionsList = ({
  getRowFocus,
  onSelect,
  suggestions,
}: {
  getRowFocus?: (index: number) => ListFocusGate | undefined
  onSelect: (suggestion: Suggestion) => void
  suggestions: Suggestion[]
}) => (
  <ScrollView style={styles.list} keyboardDismissMode='on-drag' keyboardShouldPersistTaps='handled'>
    {suggestions.map((suggestion, index) => (
      <Fragment key={`${suggestion.category}:${suggestion.value}`}>
        {index > 0 && <SearchSuggestionSeparator />}
        <SearchSuggestionListRow
          suggestion={suggestion}
          listFocus={getRowFocus?.(index)}
          onPress={() => onSelect(suggestion)}
        />
      </Fragment>
    ))}
  </ScrollView>
)

const styles = StyleSheet.create({
  list: {
    maxHeight: LIST_MAX_HEIGHT,
  },
})
