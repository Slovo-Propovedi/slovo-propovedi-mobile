import { StyleSheet, View } from 'react-native'
import { ROW_HORIZONTAL_MARGIN } from 'entities/track-list'
import { useTheme } from 'shared/ui/theme'
import { getSuggestionContentInset, getSuggestionTextIndent } from './suggestionListMetrics'

const SEPARATOR_TEST_ID = 'suggestion-separator'

/**
 * Hairline divider between two in-flow suggestion rows.
 * @param props - Props of the separator.
 * @param props.rowGutter - Horizontal gutter matching the results rows.
 */
export const SearchSuggestionSeparator = ({
  rowGutter = ROW_HORIZONTAL_MARGIN,
}: {
  rowGutter?: number
} = {}) => {
  const { currentTheme } = useTheme()

  return (
    <View
      testID={SEPARATOR_TEST_ID}
      style={[
        styles.separator,
        {
          backgroundColor: currentTheme.surface,
          marginLeft: getSuggestionTextIndent(rowGutter),
          marginRight: getSuggestionContentInset(rowGutter),
        },
      ]}
    />
  )
}

const styles = StyleSheet.create({
  separator: {
    height: 1,
  },
})
