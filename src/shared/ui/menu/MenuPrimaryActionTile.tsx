import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons'
import { Platform, StyleSheet, Text } from 'react-native'
import { PressableButton } from '../pressable-button/PressableButton'
import { FONT_SIZES, INDENTS } from '../theme/themed'
import { type ThemeColors } from '../theme/types'
import { type MenuPrimaryAction } from './menuTypes'

const ICON_SIZE = 24

/**
 * One tile of the menu's primary action grid: icon above a wrapped, centred
 * short label (iOS Music context menu style).
 * @param props - Primary action, close callback and active theme.
 * @param props.action - Tile icon, label and action.
 * @param props.onClose - Closes the menu after the action runs.
 * @param props.theme - Active theme colors.
 */
export const MenuPrimaryActionTile = ({
  action,
  onClose,
  theme,
}: {
  action: MenuPrimaryAction
  onClose: () => void
  theme: ThemeColors
}) => (
  <PressableButton
    disabled={action.disabled}
    style={[styles.tile, action.disabled && styles.tileDisabled]}
    accessibilityRole={Platform.OS === 'web' ? 'menuitem' : undefined}
    accessibilityState={action.disabled ? { disabled: true } : undefined}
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
    fontSize: FONT_SIZES.sm,
    textAlign: 'center',
  },
  tile: {
    alignItems: 'center',
    paddingHorizontal: INDENTS.low,
    paddingVertical: INDENTS.middle,
  },
  tileDisabled: { opacity: 0.5 },
})
