import { ActivityIndicator, Text } from 'react-native'
import { COLORS, useTheme } from 'shared/ui/theme'
import { TouchableItem } from 'shared/ui/touchable-item'
import { styles } from './styles'

const SUBMIT_LABEL = 'Войти'

// Кнопка отправки формы входа: спиннер во время запроса, недоступна при пустых полях.
export const AdminLoginSubmitButton = ({
  canSubmit,
  isSubmitting,
  onPress,
}: {
  canSubmit: boolean
  isSubmitting: boolean
  onPress: () => void
}) => {
  const { currentTheme } = useTheme()

  return (
    <TouchableItem
      onPress={onPress}
      disabled={!canSubmit}
      focusRingVariant='contrast'
      style={[
        styles.button,
        { backgroundColor: currentTheme.primary, opacity: canSubmit ? 1 : 0.5 },
      ]}
    >
      {isSubmitting ? (
        <ActivityIndicator color={COLORS.white} />
      ) : (
        <Text style={styles.buttonText}>{SUBMIT_LABEL}</Text>
      )}
    </TouchableItem>
  )
}
