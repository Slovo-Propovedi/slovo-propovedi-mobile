import { ActivityIndicator, type FocusEvent, Text, TextInput, View } from 'react-native'
import { INPUT_LIMITS } from 'shared/lib/validation/inputLimits'
import { PressableButton } from 'shared/ui/pressable-button'
import { COLORS, useTheme } from 'shared/ui/theme'
import { INSTANCE_URL_PREFIX } from '../lib/instanceUrl'
import { styles } from './styles'

const INPUT_LABEL = 'Новый инстанс'
const ADD_LABEL = 'Добавить'

// Строка добавления инстанса: URL-поле и кнопка «Добавить».
export const InvidiousAddRow = ({
  draft,
  isValidating,
  onAdd,
  onChangeDraft,
  onFocus,
}: {
  draft: string
  isValidating: boolean
  onAdd: () => void
  onChangeDraft: (value: string) => void
  onFocus: (event: FocusEvent) => void
}) => {
  const { currentTheme } = useTheme()

  return (
    <View style={styles.addRow}>
      <TextInput
        value={draft}
        onFocus={onFocus}
        keyboardType='url'
        autoCapitalize='none'
        onSubmitEditing={onAdd}
        onChangeText={onChangeDraft}
        accessibilityLabel={INPUT_LABEL}
        placeholder={INSTANCE_URL_PREFIX}
        maxLength={INPUT_LIMITS.invidious.url}
        placeholderTextColor={currentTheme.placeholder}
        style={[styles.input, { borderColor: currentTheme.textMuted, color: currentTheme.text }]}
      />
      <PressableButton
        onPress={onAdd}
        disabled={isValidating}
        focusRingVariant='contrast'
        style={[
          styles.addButton,
          { backgroundColor: currentTheme.primary },
          isValidating && styles.buttonDisabled,
        ]}
      >
        {isValidating ? (
          <ActivityIndicator color={COLORS.white} />
        ) : (
          <Text style={styles.addButtonText}>{ADD_LABEL}</Text>
        )}
      </PressableButton>
    </View>
  )
}
