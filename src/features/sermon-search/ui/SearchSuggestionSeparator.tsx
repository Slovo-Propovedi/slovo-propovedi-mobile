import { StyleSheet, View } from 'react-native'
import { DEFAULT_ROW_GUTTER } from 'entities/track-list'
import { getListRowContentInset } from 'shared/ui'
import { useTheme } from 'shared/ui/theme'
import { getSuggestionTextIndent } from './suggestionListMetrics'

const SEPARATOR_TEST_ID = 'suggestion-separator'

/**
 * Hairline divider between two in-flow suggestion rows.
 * @param props - Props of the separator.
 * @param props.rowGutter - Horizontal gutter matching the results rows.
 */
export const SearchSuggestionSeparator = ({
  rowGutter = DEFAULT_ROW_GUTTER,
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
          marginRight: getListRowContentInset(rowGutter),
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
