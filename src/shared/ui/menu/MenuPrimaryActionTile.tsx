import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons'
import { Platform, StyleSheet, Text } from 'react-native'
import { PressableButton } from '../pressable-button/PressableButton'
import { INDENTS } from '../theme/themed'
import { type ThemeColors } from '../theme/types'
import { MENU_CONTENT_INSET, MENU_ITEM_CONTENT_EXTRA_INSET } from './menuConstants'
import { MENU_TILE_LABEL_FONT_SIZE } from './menuFontSizes'
import { stripSoftHyphens } from './menuLabelHyphens'
import { type MenuPrimaryAction } from './menuTypes'

const ICON_SIZE = 24

/**
 * One tile of the menu's primary action grid: icon above a wrapped, centred
 * short label (iOS Music context menu style).
 * @param props - Primary action, close callback, grid edge flag and active theme.
 * @param props.action - Tile icon, label and action.
 * @param props.isLast - Grid is the last rendered element: drop the bottom padding.
 * @param props.onClose - Closes the menu after the action runs.
 * @param props.theme - Active theme colors.
 */
export const MenuPrimaryActionTile = ({
  action,
  isLast = false,
  onClose,
  theme,
}: {
  action: MenuPrimaryAction
  isLast?: boolean
  onClose: () => void
  theme: ThemeColors
}) => (
  <PressableButton
    disabled={action.disabled}
    // Soft hyphens are line-break hints only; screen readers get the plain word.
    accessibilityLabel={stripSoftHyphens(action.label)}
    accessibilityRole={Platform.OS === 'web' ? 'menuitem' : undefined}
    accessibilityState={action.disabled ? { disabled: true } : undefined}
    style={[styles.tile, isLast && styles.tileLast, action.disabled && styles.tileDisabled]}
    onPress={
      action.disabled
        ? undefined
        : () => {
            action.onPress()
            onClose()
          }
    }
  >
    {action.iconFamily === 'material-community' ? (
      <MaterialCommunityIcons
        size={ICON_SIZE}
        name={action.icon}
        color={theme.text}
        style={styles.icon}
      />
    ) : (
      <Ionicons size={ICON_SIZE} name={action.icon} color={theme.text} style={styles.icon} />
    )}
    <Text
      // Android-only hyphenation: long tile labels break like Apple Music.
      android_hyphenationFrequency='normal'
      style={[styles.label, { color: theme.text }]}
    >
      {action.label}
    </Text>
  </PressableButton>
)

const styles = StyleSheet.create({
  icon: { marginBottom: INDENTS.low },
  label: {
    fontSize: MENU_TILE_LABEL_FONT_SIZE,
    textAlign: 'center',
  },
  // User ref: grid tiles are the exception to the row extra inset — the grid
  // carries MENU_CONTENT_INSET horizontally and the tile adds none, so tile
  // content spans the full divider width (the bottom divider sits flush with
  // its edges). Being the first element, the grid takes no top padding (the
  // scroll content's vertical inset is the menu's top gap); the bottom keeps
  // the extra above the grid's bottom divider.
  tile: {
    alignItems: 'center',
    paddingBottom: MENU_CONTENT_INSET + MENU_ITEM_CONTENT_EXTRA_INSET,
    paddingTop: 0,
  },
  tileDisabled: { opacity: 0.5 },
  // No rows follow the grid: it is the last element, so the container inset is
  // the bottom edge gap and the tile drops its own bottom padding.
  tileLast: { paddingBottom: 0 },
})
