import Ionicons from '@expo/vector-icons/Ionicons'
import { Text, View } from 'react-native'
import { type PreacherItem } from 'entities/preacher'
import { BRAND_PLACEHOLDER_BLURHASH } from 'shared/brand'
import { APP_ICON_URI } from 'shared/lib/app-icon'
import { CoverImage } from 'shared/ui'
import { IconButton } from 'shared/ui/icon-button'
import { useTheme } from 'shared/ui/theme'
import { pickerStyles } from './preacherPickerStyles'

// Выбранный проповедник в форме: аватарка (или заглушка), ФИО и кнопка снятия
// выбора.
export const SelectedPreacherRow = ({
  onRemove,
  preacher,
}: {
  onRemove: () => void
  preacher: PreacherItem
}) => {
  const { currentTheme } = useTheme()
  const hasAvatar = preacher.avatar !== null

  return (
    <View style={[pickerStyles.selectedRow, { backgroundColor: currentTheme.surface }]}>
      <CoverImage
        style={pickerStyles.avatar}
        uri={hasAvatar ? preacher.avatar : APP_ICON_URI}
        blurhash={hasAvatar ? undefined : BRAND_PLACEHOLDER_BLURHASH}
      />
      <Text numberOfLines={1} style={[pickerStyles.selectedName, { color: currentTheme.text }]}>
        {preacher.name}
      </Text>
      <IconButton
        onPress={onRemove}
        accessibilityLabel={`Убрать ${preacher.name}`}
        Icon={<Ionicons size={20} name='close' color={currentTheme.textMuted} />}
      />
    </View>
  )
}
