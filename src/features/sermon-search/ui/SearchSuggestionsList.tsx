import { Fragment } from 'react'
import { ScrollView, StyleSheet } from 'react-native'
import { type ListFocusGate } from 'shared/lib/list-navigation'
import { getSuggestionKey, type Suggestion } from '../lib/suggestions'
import { SearchSuggestionListRow } from './SearchSuggestionListRow'
import { SearchSuggestionSeparator } from './SearchSuggestionSeparator'

const LIST_MAX_HEIGHT = 240

/**
 * Flat, in-flow suggestion list rendered under the page's search field.
 * @param props - Props of the list.
 * @param props.getRowFocus - Optional roving gate factory by row index.
 * @param props.onSelect - Receives the tapped suggestion.
 * @param props.rowGutter - Horizontal gutter matching the results rows.
 * @param props.suggestions - Already matched suggestions to render.
 */
export const SearchSuggestionsList = ({
  getRowFocus,
  onSelect,
  rowGutter,
  suggestions,
}: {
  getRowFocus?: (index: number) => ListFocusGate | undefined
  onSelect: (suggestion: Suggestion) => void
  rowGutter?: number
  suggestions: Suggestion[]
}) => (
  <ScrollView style={styles.list} keyboardDismissMode='on-drag' keyboardShouldPersistTaps='handled'>
    {suggestions.map((suggestion, index) => (
      <Fragment key={getSuggestionKey(suggestion)}>
        {index > 0 && <SearchSuggestionSeparator rowGutter={rowGutter} />}
        <SearchSuggestionListRow
          rowGutter={rowGutter}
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
