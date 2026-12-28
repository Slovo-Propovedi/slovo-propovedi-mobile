import { Ionicons } from '@expo/vector-icons'
import { StyleSheet, Text, View } from 'react-native'
import { BRAND_PLACEHOLDER_BLURHASH } from 'shared/brand'
import { APP_ICON_URI } from 'shared/lib/app-icon'
import { type ListFocusGate } from 'shared/lib/list-navigation'
import { ListRowItem, ListRowShell } from 'shared/ui'
import { CoverImage } from 'shared/ui/cover-image'
import { FONT_SIZES, INDENTS, RADIUSES, useTheme } from 'shared/ui/theme'
import { type Suggestion, SUGGESTION_CATEGORY_LABELS } from '../lib/suggestions'
import { SUGGESTION_AVATAR_SIZE, SUGGESTION_ICON_SIZE } from './suggestionListMetrics'

/**
 * One in-flow suggestion row: the shared full-bleed row shell (container,
 * content inset, focus ring, highlight overlay) with the leading artwork, the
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
        <View style={styles.leading}>
          {suggestion.category === 'preacher' ? (
            <CoverImage
              style={styles.avatar}
              uri={suggestion.avatar ?? APP_ICON_URI}
              blurhash={suggestion.avatar === null ? BRAND_PLACEHOLDER_BLURHASH : undefined}
            />
          ) : (
            <Ionicons name='search' size={SUGGESTION_ICON_SIZE} color={currentTheme.textMuted} />
          )}
        </View>
        <Text numberOfLines={1} style={[styles.value, { color: currentTheme.text }]}>
          {suggestion.value}
        </Text>
        <Text style={[styles.category, { color: currentTheme.textMuted }]}>{categoryLabel}</Text>
      </ListRowShell>
    </ListRowItem>
  )
}

const styles = StyleSheet.create({
  avatar: {
    borderRadius: RADIUSES.low,
    height: SUGGESTION_AVATAR_SIZE,
    width: SUGGESTION_AVATAR_SIZE,
  },
  category: {
    fontSize: FONT_SIZES.sm,
  },
  leading: {
    alignItems: 'center',
    height: SUGGESTION_AVATAR_SIZE,
    justifyContent: 'center',
    width: SUGGESTION_AVATAR_SIZE,
  },
  row: {
    gap: INDENTS.middle,
  },
  value: {
    flex: 1,
    fontSize: FONT_SIZES.md,
  },
})
