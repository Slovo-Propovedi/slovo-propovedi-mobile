import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons'
import { type ComponentProps } from 'react'
import { type AccessibilityState, Platform, Text, View } from 'react-native'
import { PressableButton } from 'shared/ui/pressable-button'
import { useTheme } from 'shared/ui/theme'
import { styles } from './PlayerMenu.styles'

const ICON_SIZE = 24

type RowIcon =
  | { family: 'material-community'; name: ComponentProps<typeof MaterialCommunityIcons>['name'] }
  | { family?: 'ionicons'; name: ComponentProps<typeof Ionicons>['name'] }

export const PlayerMenuRow = ({
  accessibilityLabel,
  accessibilityState,
  disabled = false,
  highlighted = false,
  icon,
  isFirst = false,
  isLast = false,
  onPress,
  secondary,
  title,
}: {
  accessibilityLabel?: string
  accessibilityState?: AccessibilityState
  disabled?: boolean
  highlighted?: boolean
  icon?: RowIcon
  isFirst?: boolean
  isLast?: boolean
  onPress: () => void
  secondary?: string
  title: string
}) => {
  const { currentTheme } = useTheme()
  const contentColor = highlighted ? currentTheme.primary : currentTheme.text

  return (
    <PressableButton
      disabled={disabled}
      accessibilityLabel={accessibilityLabel}
      onPress={disabled ? undefined : onPress}
      accessibilityRole={Platform.OS === 'web' ? 'menuitem' : undefined}
      accessibilityState={accessibilityState ?? (disabled ? { disabled: true } : undefined)}
      style={[
        styles.menuRow,
        secondary ? undefined : styles.menuRowCompact,
        isFirst && styles.menuRowFirst,
        isLast && styles.menuRowLast,
        disabled && styles.menuRowDisabled,
      ]}
    >
      <View style={styles.iconColumn}>
        {icon &&
          (icon.family === 'material-community' ? (
            <MaterialCommunityIcons size={ICON_SIZE} name={icon.name} color={contentColor} />
          ) : (
            <Ionicons size={ICON_SIZE} name={icon.name} color={contentColor} />
          ))}
      </View>
      <View style={styles.textColumn}>
        <Text style={[styles.menuRowText, { color: contentColor }]}>{title}</Text>
        {secondary ? (
          <Text style={[styles.menuRowSecondary, { color: currentTheme.textMuted }]}>
            {secondary}
          </Text>
        ) : null}
      </View>
    </PressableButton>
  )
}
