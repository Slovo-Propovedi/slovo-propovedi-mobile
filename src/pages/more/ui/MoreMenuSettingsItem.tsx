import { Ionicons } from '@expo/vector-icons'
import { type StyleProp, Text, View, type ViewStyle } from 'react-native'
import { OnboardingTarget } from 'features/onboarding'
import { type ListFocusGate } from 'shared/lib/list-navigation'
import { useTheme, withAlpha } from 'shared/ui/theme'
import { TouchableItem } from 'shared/ui/touchable-item'
import { styles } from './styles'

const FOCUSED_ROW_ALPHA = 0.12

export const MoreMenuSettingsItem = ({
  description,
  icon,
  listFocus,
  onboardingTargetId,
  onPress,
  style,
  title,
}: {
  description?: string
  icon?: keyof typeof Ionicons.glyphMap
  listFocus?: ListFocusGate
  onboardingTargetId?: string
  onPress: () => void
  style?: StyleProp<ViewStyle>
  title: string
}) => {
  const { currentTheme } = useTheme()

  return (
    <OnboardingTarget id={onboardingTargetId}>
      <TouchableItem
        onPress={onPress}
        ref={listFocus?.rowRef}
        onBlur={listFocus?.onBlur}
        onFocus={listFocus?.onFocus}
        tabIndex={listFocus?.tabIndex}
        focusable={listFocus?.native?.focusable}
        nextFocusUp={listFocus?.native?.nextFocusUp}
        nextFocusDown={listFocus?.native?.nextFocusDown}
        nextFocusLeft={listFocus?.native?.nextFocusLeft}
        nextFocusRight={listFocus?.native?.nextFocusRight}
        hasTVPreferredFocus={listFocus?.native?.hasTVPreferredFocus}
        style={[
          styles.itemContainer,
          { backgroundColor: currentTheme.surface },
          style,
          listFocus?.highlighted === true && {
            backgroundColor: withAlpha(currentTheme.primary, FOCUSED_ROW_ALPHA),
          },
        ]}
      >
        <View style={styles.itemContent}>
          {icon ? (
            <Ionicons size={24} name={icon} style={styles.itemIcon} color={currentTheme.text} />
          ) : null}
          <View style={styles.itemTextContainer}>
            <Text style={[styles.itemTitle, { color: currentTheme.text }]}>{title}</Text>
            {description ? (
              <Text style={[styles.itemDescription, { color: currentTheme.textMuted }]}>
                {description}
              </Text>
            ) : null}
          </View>
        </View>
      </TouchableItem>
    </OnboardingTarget>
  )
}
