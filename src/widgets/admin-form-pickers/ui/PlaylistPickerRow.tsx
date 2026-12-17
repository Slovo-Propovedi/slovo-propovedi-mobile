import { Checkbox } from 'expo-checkbox'
import { Text, View } from 'react-native'
import { type APITypes } from 'shared/api'
import { type ListFocusGate } from 'shared/lib/list-navigation'
import { useTheme, withAlpha } from 'shared/ui/theme'
import { TouchableItem } from 'shared/ui/touchable-item'
import { pickerStyles } from './pickerStyles'

const FOCUSED_ROW_ALPHA = 0.12

// Строка плейлиста в поисковом списке выбора: чекбокс, название, счётчик.
export const PlaylistPickerRow = ({
  isSelected,
  listFocus,
  onToggle,
  playlist,
}: {
  isSelected: boolean
  listFocus?: ListFocusGate
  onToggle: () => void
  playlist: APITypes.PlaylistEntity
}) => {
  const { currentTheme } = useTheme()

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
      <View style={pickerStyles.rowBody}>
        <Text numberOfLines={1} style={[pickerStyles.rowTitle, { color: currentTheme.text }]}>
          {playlist.title}
        </Text>
        <Text style={[pickerStyles.rowMeta, { color: currentTheme.textMuted }]}>
          {`${playlist.sermons.length} проповедей`}
        </Text>
      </View>
    </TouchableItem>
  )
}
