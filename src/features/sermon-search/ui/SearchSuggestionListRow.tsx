import { Ionicons } from '@expo/vector-icons'
import { StyleSheet, Text } from 'react-native'
import { type ListFocusGate } from 'shared/lib/list-navigation'
import { ListRowItem } from 'shared/ui'
import { PressableButton } from 'shared/ui/pressable-button'
import { FONT_SIZES, INDENTS, useTheme, withAlpha } from 'shared/ui/theme'
import { type Suggestion, SUGGESTION_CATEGORY_LABELS } from '../lib/suggestions'
import { SUGGESTION_ICON_SIZE } from './suggestionListMetrics'

const FOCUSED_ROW_ALPHA = 0.12

/**
 * One in-flow suggestion row: magnifier, value and its category caption.
 * @param props - Props of the row.
 * @param props.listFocus - Opt-in roving focus gate of the row.
 * @param props.onPress - Selects this suggestion.
 * @param props.suggestion - The suggestion to show.
 */
export const SearchSuggestionListRow = ({
  listFocus,
  onPress,
  suggestion,
}: {
  listFocus?: ListFocusGate
  onPress: () => void
  suggestion: Suggestion
}) => {
  const { currentTheme } = useTheme()
  const categoryLabel = SUGGESTION_CATEGORY_LABELS[suggestion.category]

  return (
    <ListRowItem>
      <PressableButton
        onPress={onPress}
        ref={listFocus?.rowRef}
        onBlur={listFocus?.onBlur}
        onFocus={listFocus?.onFocus}
        tabIndex={listFocus?.tabIndex}
        {...listFocus?.native}
        accessibilityLabel={`${suggestion.value}, ${categoryLabel}`}
        style={[
          styles.row,
          listFocus?.highlighted === true && {
            backgroundColor: withAlpha(currentTheme.primary, FOCUSED_ROW_ALPHA),
          },
        ]}
      >
        <Ionicons name='search' size={SUGGESTION_ICON_SIZE} color={currentTheme.textMuted} />
        <Text numberOfLines={1} style={[styles.value, { color: currentTheme.text }]}>
          {suggestion.value}
        </Text>
        <Text style={[styles.category, { color: currentTheme.textMuted }]}>{categoryLabel}</Text>
      </PressableButton>
    </ListRowItem>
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
