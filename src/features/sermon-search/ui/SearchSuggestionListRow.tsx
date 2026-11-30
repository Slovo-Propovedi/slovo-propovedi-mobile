import { Ionicons } from '@expo/vector-icons'
import { StyleSheet, Text } from 'react-native'
import { PressableButton } from 'shared/ui/pressable-button'
import { FONT_SIZES, INDENTS, useTheme } from 'shared/ui/theme'
import { type Suggestion, SUGGESTION_CATEGORY_LABELS } from '../lib/suggestions'
import { SUGGESTION_ICON_SIZE } from './suggestionListMetrics'

/**
 * One in-flow suggestion row: magnifier, value and its category caption.
 * @param props - Props of the row.
 * @param props.onPress - Selects this suggestion.
 * @param props.suggestion - The suggestion to show.
 */
export const SearchSuggestionListRow = ({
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
      style={styles.row}
      accessibilityLabel={`${suggestion.value}, ${categoryLabel}`}
    >
      <Ionicons name='search' size={SUGGESTION_ICON_SIZE} color={currentTheme.textMuted} />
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
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: INDENTS.middle,
    paddingHorizontal: INDENTS.medium,
    paddingVertical: INDENTS.middle,
  },
  value: {
    flex: 1,
    fontSize: FONT_SIZES.md,
  },
})
