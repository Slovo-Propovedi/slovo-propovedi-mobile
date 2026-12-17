import { Checkbox } from 'expo-checkbox'
import { Text, View } from 'react-native'
import { formatSermonReference } from 'entities/sermon'
import { type ListFocusGate } from 'shared/lib/list-navigation'
import { CoverImage } from 'shared/ui'
import { useTheme, withAlpha } from 'shared/ui/theme'
import { TouchableItem } from 'shared/ui/touchable-item'
import { type SermonOption } from '../lib/sermonOption'
import { pickerStyles } from './pickerStyles'

const FOCUSED_ROW_ALPHA = 0.12

// Строка проповеди в поисковом списке выбора: обложка, название, подпись-ссылка.
export const SermonPickerRow = ({
  isSelected,
  listFocus,
  onToggle,
  sermon,
}: {
  isSelected: boolean
  listFocus?: ListFocusGate
  onToggle: () => void
  sermon: SermonOption
}) => {
  const { currentTheme } = useTheme()
  const reference = formatSermonReference({
    book: sermon.book,
    chapter: sermon.chapter,
    verse: sermon.verse,
  })
  const subtitle = [sermon.artist, reference].filter(Boolean).join(' · ')

  return (
    <TouchableItem
      onPress={onToggle}
      ref={listFocus?.rowRef}
      onBlur={listFocus?.onBlur}
      onFocus={listFocus?.onFocus}
      tabIndex={listFocus?.tabIndex}
      accessibilityState={{ checked: isSelected }}
      style={[
        pickerStyles.row,
        listFocus?.highlighted === true && {
          backgroundColor: withAlpha(currentTheme.primary, FOCUSED_ROW_ALPHA),
        },
      ]}
    >
      <Checkbox
        value={isSelected}
        style={pickerStyles.checkbox}
        color={isSelected ? currentTheme.primary : currentTheme.textMuted}
      />
      <CoverImage
        uri={sermon.artwork}
        style={pickerStyles.rowArtwork}
        blurhash={sermon.cover?.blurhash}
        imageStyle={pickerStyles.rowArtwork}
        imageWidth={sermon.cover?.imageWidth}
        imageHeight={sermon.cover?.imageHeight}
      />
      <View style={pickerStyles.rowBody}>
        <Text numberOfLines={1} style={[pickerStyles.rowTitle, { color: currentTheme.text }]}>
          {sermon.title}
        </Text>
        {subtitle ? (
          <Text numberOfLines={1} style={[pickerStyles.rowMeta, { color: currentTheme.textMuted }]}>
            {subtitle}
          </Text>
        ) : null}
      </View>
    </TouchableItem>
  )
}
