import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons'
import { Platform, StyleSheet, Text } from 'react-native'
import { PressableButton } from '../pressable-button/PressableButton'
import { FONT_SIZES, INDENTS } from '../theme/themed'
import { type ThemeColors } from '../theme/types'
import { type MenuItem } from './MenuDropdown'

const ICON_SIZE = 18
const ICON_MARGIN_RIGHT = 8

/**
 * One pressable row of a menu dropdown.
 * @param props - Menu item, close callback and active theme.
 * @param props.item - Menu entry text, icon and action.
 * @param props.onClose - Closes the menu after the item action runs.
 * @param props.theme - Active theme colors.
 */
export const MenuDropdownItem = ({
  item,
  onClose,
  theme,
}: {
  item: MenuItem
  onClose: () => void
  theme: ThemeColors
}) => (
  <PressableButton
    disabled={item.disabled}
    style={[styles.item, item.disabled && styles.itemDisabled]}
    accessibilityRole={Platform.OS === 'web' ? 'menuitem' : undefined}
    accessibilityState={item.disabled ? { disabled: true } : undefined}
    onPress={
      item.disabled
        ? undefined
        : () => {
            item.onPress()
            onClose()
          }
    }
  >
    {item.icon &&
      (item.iconFamily === 'material-community' ? (
        <MaterialCommunityIcons
          size={ICON_SIZE}
          name={item.icon}
          color={theme.text}
          style={styles.itemIcon}
        />
      ) : (
        <Ionicons size={ICON_SIZE} name={item.icon} color={theme.text} style={styles.itemIcon} />
      ))}
    <Text style={[styles.itemText, { color: theme.text }]}>{item.text}</Text>
  </PressableButton>
)

const styles = StyleSheet.create({
  item: {
    alignItems: 'center',
    flexDirection: 'row',
    padding: INDENTS.medium,
  },
  itemDisabled: { opacity: 0.5 },
  itemIcon: {
    marginRight: ICON_MARGIN_RIGHT,
  },
  itemText: {
    fontSize: FONT_SIZES.base,
  },
})
