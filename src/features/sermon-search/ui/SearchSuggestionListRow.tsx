import { Ionicons } from '@expo/vector-icons'
import { StyleSheet, Text, View } from 'react-native'
import { ROW_HORIZONTAL_MARGIN } from 'entities/track-list'
import { type ListFocusGate } from 'shared/lib/list-navigation'
import { ListRowItem } from 'shared/ui'
import { PressableButton } from 'shared/ui/pressable-button'
import { FONT_SIZES, INDENTS, useTheme, withAlpha } from 'shared/ui/theme'
import { type Suggestion, SUGGESTION_CATEGORY_LABELS } from '../lib/suggestions'
import { getSuggestionContentInset, SUGGESTION_ICON_SIZE } from './suggestionListMetrics'

const FOCUSED_ROW_ALPHA = 0.12

/**
 * One in-flow suggestion row: magnifier, value and its category caption.
 * The row spans the full list width; only its inner padding and focus ring
 * mirror the result row's content inset and gutter.
 * @param props - Props of the row.
 * @param props.listFocus - Opt-in roving focus gate of the row.
 * @param props.onPress - Selects this suggestion.
 * @param props.rowGutter - Horizontal gutter matching the results rows.
 * @param props.suggestion - The suggestion to show.
 */
export const SearchSuggestionListRow = ({
  listFocus,
  onPress,
  rowGutter = ROW_HORIZONTAL_MARGIN,
  suggestion,
}: {
  listFocus?: ListFocusGate
  onPress: () => void
  rowGutter?: number
  suggestion: Suggestion
}) => {
  const { currentTheme } = useTheme()
  const categoryLabel = SUGGESTION_CATEGORY_LABELS[suggestion.category]
  const contentInset = getSuggestionContentInset(rowGutter)

  return (
    <ListRowItem>
      <PressableButton
        onPress={onPress}
        ref={listFocus?.rowRef}
        onBlur={listFocus?.onBlur}
        onFocus={listFocus?.onFocus}
        tabIndex={listFocus?.tabIndex}
        {...listFocus?.native}
        focusRingHorizontalInset={rowGutter}
        style={[styles.row, { paddingHorizontal: contentInset }]}
        accessibilityLabel={`${suggestion.value}, ${categoryLabel}`}
      >
        {listFocus?.highlighted === true ? (
          <View
            pointerEvents='none'
            style={[
              styles.highlight,
              {
                backgroundColor: withAlpha(currentTheme.primary, FOCUSED_ROW_ALPHA),
                left: rowGutter,
                right: rowGutter,
              },
            ]}
          />
        ) : null}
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
  highlight: {
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: INDENTS.middle,
    paddingVertical: INDENTS.middle,
  },
  value: {
    flex: 1,
    fontSize: FONT_SIZES.md,
  },
})
