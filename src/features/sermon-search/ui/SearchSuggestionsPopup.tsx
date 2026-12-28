import { ScrollView, StyleSheet } from 'react-native'
import { TAB_BAR_ISLAND_HEIGHT_EXPANDED } from 'shared/ui/layout'
import { INDENTS, RADIUSES, useTheme } from 'shared/ui/theme'
import { getSuggestionKey, type Suggestion } from '../lib/suggestions'
import { SearchSuggestionRow } from './SearchSuggestionRow'

/**
 * The legacy dropdown that floats above the retired bottom search pill.
 * @param props - Props of the dropdown.
 * @param props.onSelect - Receives the tapped suggestion.
 * @param props.suggestions - Already matched suggestions to render.
 */
export const SearchSuggestionsPopup = ({
  onSelect,
  suggestions,
}: {
  onSelect: (suggestion: Suggestion) => void
  suggestions: Suggestion[]
}) => {
  const { currentTheme } = useTheme()

  return (
    <ScrollView
      keyboardShouldPersistTaps='handled'
      style={[styles.dropdown, { backgroundColor: currentTheme.surface }]}
    >
      {suggestions.map(suggestion => (
        <SearchSuggestionRow
          suggestion={suggestion}
          key={getSuggestionKey(suggestion)}
          onPress={() => onSelect(suggestion)}
        />
      ))}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  dropdown: {
    borderRadius: RADIUSES.middle,
    // The bottom pill hosts the field, so there the dropdown opens UPWARD: its
    // bottom edge sits one gap above the pill's top edge. The open field is always
    // the expanded bar height, so the dropdown clears it in every bar state.
    bottom: TAB_BAR_ISLAND_HEIGHT_EXPANDED + INDENTS.low,
    boxShadow: '0px 4px 8px rgba(0,0,0,0.3)',
    elevation: 8,
    left: 0,
    maxHeight: 240,
    position: 'absolute',
    right: 0,
    zIndex: 1,
  },
})
