import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons'
import { Platform, StyleSheet, Text, View } from 'react-native'
import { PressableButton } from '../pressable-button/PressableButton'
import { FONT_SIZES, INDENTS } from '../theme/themed'
import { type ThemeColors } from '../theme/types'
import { type MenuItem } from './menuTypes'

const ICON_SIZE = 24
const ICON_MARGIN_RIGHT = 12

/**
 * One pressable row of a menu dropdown: fixed-width icon column, title and an
 * optional muted subtitle line (iOS-style inset row).
 * @param props - Menu item, close callback and active theme.
 * @param props.item - Menu entry text, optional subtitle, icon and action.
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
    <View style={styles.iconColumn}>
      {item.icon &&
        (item.iconFamily === 'material-community' ? (
          <MaterialCommunityIcons size={ICON_SIZE} name={item.icon} color={theme.text} />
        ) : (
          <Ionicons size={ICON_SIZE} name={item.icon} color={theme.text} />
        ))}
    </View>
    <View style={styles.textColumn}>
      <Text style={[styles.itemText, { color: theme.text }]}>{item.text}</Text>
      {item.subtitle ? (
        <Text style={[styles.itemSubtitle, { color: theme.textMuted }]}>{item.subtitle}</Text>
      ) : null}
    </View>
  </PressableButton>
)

const styles = StyleSheet.create({
  iconColumn: {
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: ICON_MARGIN_RIGHT,
    width: ICON_SIZE,
  },
  item: {
    alignItems: 'center',
    flexDirection: 'row',
    padding: INDENTS.medium,
  },
  itemDisabled: { opacity: 0.5 },
  itemSubtitle: {
    fontSize: FONT_SIZES.sm,
    marginTop: 2,
  },
  itemText: {
    fontSize: FONT_SIZES.md,
  },
  textColumn: { flex: 1 },
})
