import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons'
import { Platform, StyleSheet, Text, View } from 'react-native'
import { PressableButton } from '../pressable-button/PressableButton'
import { FONT_SIZES, INDENTS } from '../theme/themed'
import { type ThemeColors } from '../theme/types'
import { MENU_CONTENT_INSET, MENU_ITEM_CONTENT_EXTRA_INSET } from './menuConstants'
import { MENU_ITEM_FONT_SIZE } from './menuFontSizes'
import { type MenuItem } from './menuTypes'

const ICON_SIZE = 24
const ICON_MARGIN_RIGHT = 12
// Compact single-line row: 24px icon + 10px padding top/bottom = 44px target.
const COMPACT_ROW_PADDING_VERTICAL = 10
const MIN_TOUCH_TARGET = 44

/**
 * One pressable row of a menu dropdown: fixed-width icon column, title and an
 * optional muted subtitle line (iOS-style inset row). Rows without a subtitle
 * render compact single-line; rows with one keep the taller two-line padding.
 * First/last rows drop their own edge padding so the container's vertical
 * inset is the menu's edge gap (no stacking).
 * @param props - Menu item, close callback, edge flags and active theme.
 * @param props.isFirst - First rendered element: drop the top padding.
 * @param props.isLast - Last rendered element: drop the bottom padding.
 * @param props.item - Menu entry text, optional subtitle, icon and action.
 * @param props.onClose - Closes the menu after the item action runs.
 * @param props.theme - Active theme colors.
 */
export const MenuDropdownItem = ({
  isFirst = false,
  isLast = false,
  item,
  onClose,
  theme,
}: {
  isFirst?: boolean
  isLast?: boolean
  item: MenuItem
  onClose: () => void
  theme: ThemeColors
}) => (
  <PressableButton
    disabled={item.disabled}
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
    style={[
      styles.item,
      item.subtitle ? undefined : styles.itemCompact,
      isFirst && styles.itemFirst,
      isLast && styles.itemLast,
      item.disabled && styles.itemDisabled,
    ]}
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
  // User ref: the extra inset applies on all four sides of each item, so the
  // content stays narrower than the divider span.
  item: {
    alignItems: 'center',
    flexDirection: 'row',
    paddingHorizontal: MENU_CONTENT_INSET + MENU_ITEM_CONTENT_EXTRA_INSET,
    paddingVertical: INDENTS.medium + MENU_ITEM_CONTENT_EXTRA_INSET,
  },
  itemCompact: {
    minHeight: MIN_TOUCH_TARGET,
    paddingVertical: COMPACT_ROW_PADDING_VERTICAL + MENU_ITEM_CONTENT_EXTRA_INSET,
  },
  itemDisabled: { opacity: 0.5 },
  // User ref: menu edge gap equals MENU_CONTENT_INSET only — the container's
  // vertical inset covers it, so an edge row drops its own side padding.
  itemFirst: { paddingTop: 0 },
  itemLast: { paddingBottom: 0 },
  itemSubtitle: {
    fontSize: FONT_SIZES.sm,
    marginTop: 2,
  },
  itemText: {
    fontSize: MENU_ITEM_FONT_SIZE,
  },
  textColumn: { flex: 1 },
})
