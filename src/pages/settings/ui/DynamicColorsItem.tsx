import { Ionicons } from '@expo/vector-icons'
import { useAction, useAtom } from '@reatom/npm-react'
import { type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native'
import { CheckboxIndicator } from 'shared/ui/form'
import {
  COLORS,
  dynamicColorsEnabledAtom,
  FONT_SIZES,
  INDENTS,
  setDynamicColors,
  useTheme,
} from 'shared/ui/theme'
import { TouchableItem } from 'shared/ui/touchable-item'

export const DynamicColorsItem = ({ style }: { style?: StyleProp<ViewStyle> }) => {
  const [enabled] = useAtom(dynamicColorsEnabledAtom)
  const setEnabled = useAction(setDynamicColors)
  const { currentTheme } = useTheme()

  const handleToggle = () => {
    setEnabled(!enabled)
  }

  return (
    <TouchableItem
      onPress={handleToggle}
      accessibilityState={{ checked: enabled }}
      style={[styles.container, { backgroundColor: currentTheme.surface }, style]}
    >
      <View style={styles.content}>
        <Ionicons
          size={24}
          style={styles.icon}
          name='color-wand-outline'
          color={currentTheme.text}
        />
        <View style={styles.textContainer}>
          <Text style={[styles.title, { color: currentTheme.text }]}>Динамические цвета</Text>
          <Text style={[styles.description, { color: currentTheme.textMuted }]}>
            Цвета подстраиваются под обои (Material You)
          </Text>
        </View>
        <CheckboxIndicator
          value={enabled}
          style={styles.checkbox}
          color={enabled ? currentTheme.primary : undefined}
        />
      </View>
    </TouchableItem>
  )
}

const styles = StyleSheet.create({
  checkbox: {
    borderRadius: 4,
    height: 22,
    width: 22,
  },
  container: {
    borderBottomColor: COLORS.disabled,
    borderBottomWidth: 1,
    paddingHorizontal: INDENTS.high,
    paddingVertical: INDENTS.high,
  },
  content: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  description: {
    fontSize: FONT_SIZES.sm,
    marginTop: INDENTS.low,
  },
  icon: {
    marginRight: INDENTS.medium,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontSize: FONT_SIZES.base,
  },
})
