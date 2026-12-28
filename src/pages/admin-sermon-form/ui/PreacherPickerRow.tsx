import { Checkbox } from 'expo-checkbox'
import { Text, View } from 'react-native'
import { type PreacherItem } from 'entities/preacher'
import { BRAND_PLACEHOLDER_BLURHASH } from 'shared/brand'
import { APP_ICON_URI } from 'shared/lib/app-icon'
import { type ListFocusGate } from 'shared/lib/list-navigation'
import { CoverImage } from 'shared/ui'
import { useTheme, withAlpha } from 'shared/ui/theme'
import { TouchableItem } from 'shared/ui/touchable-item'
import { pickerStyles } from './preacherPickerStyles'

const FOCUSED_ROW_ALPHA = 0.12

// Строка проповедника в поисковом списке выбора: чекбокс, аватарка
// (брендовая заглушка при её отсутствии) и ФИО.
export const PreacherPickerRow = ({
  isSelected,
  listFocus,
  onToggle,
  preacher,
}: {
  isSelected: boolean
  listFocus?: ListFocusGate
  onToggle: () => void
  preacher: PreacherItem
}) => {
  const { currentTheme } = useTheme()
  const hasAvatar = preacher.avatar !== null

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
        style={pickerStyles.avatar}
        uri={hasAvatar ? preacher.avatar : APP_ICON_URI}
        blurhash={hasAvatar ? undefined : BRAND_PLACEHOLDER_BLURHASH}
      />
      <View style={pickerStyles.rowBody}>
        <Text numberOfLines={1} style={[pickerStyles.rowTitle, { color: currentTheme.text }]}>
          {preacher.name}
        </Text>
      </View>
    </TouchableItem>
  )
}
