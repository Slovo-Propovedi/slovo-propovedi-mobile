import { Ionicons } from '@expo/vector-icons'
import { useAction, useAtom } from '@reatom/npm-react'
import { type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native'
import { OnboardingTarget } from 'features/onboarding'
import { setToursDisabled, toursDisabledAtom } from 'shared/model'
import { CheckboxIndicator } from 'shared/ui/form'
import { COLORS, FONT_SIZES, INDENTS, useTheme } from 'shared/ui/theme'
import { TouchableItem } from 'shared/ui/touchable-item'

export const ToursSettingsItem = ({
  onboardingTargetId,
  style,
}: {
  onboardingTargetId?: string
  style?: StyleProp<ViewStyle>
}) => {
  const [disabled] = useAtom(toursDisabledAtom)
  const setDisabled = useAction(setToursDisabled)
  const { currentTheme } = useTheme()

  const handleToggle = () => {
    setDisabled(!disabled)
  }

  return (
    <OnboardingTarget id={onboardingTargetId}>
      <TouchableItem
        onPress={handleToggle}
        accessibilityState={{ checked: !disabled }}
        style={[styles.container, { backgroundColor: currentTheme.surface }, style]}
      >
        <View style={styles.content}>
          <Ionicons
            size={24}
            style={styles.icon}
            color={currentTheme.text}
            name='help-circle-outline'
          />
          <View style={styles.textContainer}>
            <Text style={[styles.title, { color: currentTheme.text }]}>Обзоры и подсказки</Text>
            <Text style={[styles.description, { color: currentTheme.textMuted }]}>
              Кнопка «?» на экранах и автопоказ обзоров
            </Text>
          </View>
          <CheckboxIndicator
            value={!disabled}
            style={styles.checkbox}
            color={!disabled ? currentTheme.primary : undefined}
          />
        </View>
      </TouchableItem>
    </OnboardingTarget>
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
