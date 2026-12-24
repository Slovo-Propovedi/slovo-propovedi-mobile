import { Ionicons } from '@expo/vector-icons'
import { StyleSheet, Text } from 'react-native'
import { type ListFocusGate } from 'shared/lib/list-navigation'
import { ListRowItem, ListRowShell } from 'shared/ui'
import { FONT_SIZES, INDENTS, useTheme } from 'shared/ui/theme'
import { type Suggestion, SUGGESTION_CATEGORY_LABELS } from '../lib/suggestions'
import { SUGGESTION_ICON_SIZE } from './suggestionListMetrics'

/**
 * One in-flow suggestion row: the shared full-bleed row shell (container,
 * content inset, focus ring, highlight overlay) with the magnifier, the
 * suggestion value and its category caption as content.
 * @param props - Props of the row.
 * @param props.listFocus - Opt-in roving focus gate of the row.
 * @param props.onPress - Selects this suggestion.
 * @param props.rowGutter - Horizontal gutter matching the results rows.
 * @param props.suggestion - The suggestion to show.
 */
export const SearchSuggestionListRow = ({
  listFocus,
  onPress,
  rowGutter,
  suggestion,
}: {
  listFocus?: ListFocusGate
  onPress: () => void
  rowGutter?: number
  suggestion: Suggestion
}) => {
  const { currentTheme } = useTheme()
  const categoryLabel = SUGGESTION_CATEGORY_LABELS[suggestion.category]

  return (
    <ListRowItem>
      <ListRowShell
        onPress={onPress}
        gutter={rowGutter}
        style={styles.row}
        listFocus={listFocus}
        accessibilityLabel={`${suggestion.value}, ${categoryLabel}`}
      >
        <Ionicons name='search' size={SUGGESTION_ICON_SIZE} color={currentTheme.textMuted} />
        <Text numberOfLines={1} style={[styles.value, { color: currentTheme.text }]}>
          {suggestion.value}
        </Text>
        <Text style={[styles.category, { color: currentTheme.textMuted }]}>{categoryLabel}</Text>
      </ListRowShell>
    </ListRowItem>
  )
}

const styles = StyleSheet.create({
  category: {
    fontSize: FONT_SIZES.sm,
  },
  row: {
    gap: INDENTS.middle,
  },
  value: {
    flex: 1,
    fontSize: FONT_SIZES.md,
  },
})
