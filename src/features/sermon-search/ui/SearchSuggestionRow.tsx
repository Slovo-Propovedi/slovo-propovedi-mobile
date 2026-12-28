import { Ionicons } from '@expo/vector-icons'
import { StyleSheet, Text, View } from 'react-native'
import { BRAND_PLACEHOLDER_BLURHASH } from 'shared/brand'
import { APP_ICON_URI } from 'shared/lib/app-icon'
import { CoverImage } from 'shared/ui/cover-image'
import { PressableButton } from 'shared/ui/pressable-button'
import { FONT_SIZES, INDENTS, RADIUSES, useTheme } from 'shared/ui/theme'
import { type Suggestion, SUGGESTION_CATEGORY_LABELS } from '../lib/suggestions'
import { SUGGESTION_AVATAR_SIZE, SUGGESTION_ICON_SIZE } from './suggestionListMetrics'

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
    </PressableButton>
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
    marginLeft: INDENTS.middle,
  },
  leading: {
    alignItems: 'center',
    height: SUGGESTION_AVATAR_SIZE,
    justifyContent: 'center',
    marginRight: INDENTS.middle,
    width: SUGGESTION_AVATAR_SIZE,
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
