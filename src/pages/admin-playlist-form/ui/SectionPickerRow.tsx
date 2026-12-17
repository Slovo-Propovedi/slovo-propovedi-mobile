import { Checkbox } from 'expo-checkbox'
import { Text, View } from 'react-native'
import { type ListFocusGate } from 'shared/lib/list-navigation'
import { useTheme, withAlpha } from 'shared/ui/theme'
import { TouchableItem } from 'shared/ui/touchable-item'
import { pickerStyles } from './pickerStyles'

const FOCUSED_ROW_ALPHA = 0.12

// Строка раздела в списке выбора: чекбокс и название.
export const SectionPickerRow = ({
  isSelected,
  listFocus,
  onToggle,
  title,
}: {
  isSelected: boolean
  listFocus?: ListFocusGate
  onToggle: () => void
  title: string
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
          {title}
        </Text>
      </View>
    </TouchableItem>
  )
}
