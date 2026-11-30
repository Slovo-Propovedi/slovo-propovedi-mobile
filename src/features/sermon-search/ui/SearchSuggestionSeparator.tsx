import { StyleSheet, View } from 'react-native'
import { INDENTS, useTheme } from 'shared/ui/theme'
import { SUGGESTION_TEXT_INDENT } from './suggestionListMetrics'

const SEPARATOR_TEST_ID = 'suggestion-separator'

/** Hairline divider between two in-flow suggestion rows. */
export const SearchSuggestionSeparator = () => {
  const { currentTheme } = useTheme()

  return (
    <View
      testID={SEPARATOR_TEST_ID}
      style={[styles.separator, { backgroundColor: currentTheme.surface }]}
    />
  )
}

const styles = StyleSheet.create({
  separator: {
    height: 1,
    marginLeft: SUGGESTION_TEXT_INDENT,
    marginRight: INDENTS.medium,
  },
})
