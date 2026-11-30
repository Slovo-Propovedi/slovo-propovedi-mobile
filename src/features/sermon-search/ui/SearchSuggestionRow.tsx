import { StyleSheet, Text } from 'react-native'
import { PressableButton } from 'shared/ui/pressable-button'
import { FONT_SIZES, INDENTS, useTheme } from 'shared/ui/theme'
import { type Suggestion, SUGGESTION_CATEGORY_LABELS } from '../lib/suggestions'

/**
 * A single row of the legacy floating dropdown.
 * @param props - Props of the row.
 * @param props.onPress - Selects this suggestion.
 * @param props.suggestion - The suggestion to show.
 */
export const SearchSuggestionRow = ({
  onPress,
  suggestion,
}: {
  onPress: () => void
  suggestion: Suggestion
}) => {
  const { currentTheme } = useTheme()
  const categoryLabel = SUGGESTION_CATEGORY_LABELS[suggestion.category]

  return (
    <PressableButton
      onPress={onPress}
      accessibilityLabel={`${suggestion.value}, ${categoryLabel}`}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: pressed ? currentTheme.card : 'transparent' },
      ]}
    >
      <Text numberOfLines={1} style={[styles.value, { color: currentTheme.text }]}>
        {suggestion.value}
      </Text>
      <Text style={[styles.category, { color: currentTheme.textMuted }]}>{categoryLabel}</Text>
    </PressableButton>
  )
}

const styles = StyleSheet.create({
  category: {
    fontSize: FONT_SIZES.sm,
    marginLeft: INDENTS.middle,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    paddingHorizontal: INDENTS.medium,
    paddingVertical: INDENTS.middle,
  },
  value: {
    flex: 1,
    fontSize: FONT_SIZES.md,
  },
})
