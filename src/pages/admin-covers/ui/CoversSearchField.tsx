import { ActivityIndicator, TextInput, View } from 'react-native'
import { INPUT_LIMITS } from 'shared/lib/validation/inputLimits'
import { useFormFieldScroll } from 'shared/ui/form'
import { useTheme } from 'shared/ui/theme'
import { styles } from './styles'

/**
 * Server-side covers search: the value is the raw input, debouncing and the
 * request live in `useCovers`.
 * @param props - Current search text, change handler and request state.
 * @param props.isLoading - Whether a page request is in flight.
 * @param props.onChangeText - Receives the raw search text.
 * @param props.value - Current search text.
 */
export const CoversSearchField = ({
  isLoading,
  onChangeText,
  value,
}: {
  isLoading: boolean
  onChangeText: (value: string) => void
  value: string
}) => {
  const { currentTheme } = useTheme()
  const scrollFieldIntoView = useFormFieldScroll()

  return (
    <View style={styles.searchRow}>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        accessibilityLabel='Поиск обложек'
        placeholder='Название или имя файла'
        maxLength={INPUT_LIMITS.cover.search}
        onFocus={scrollFieldIntoView ?? undefined}
        placeholderTextColor={currentTheme.placeholder}
        style={[
          styles.searchInput,
          { borderColor: currentTheme.textMuted, color: currentTheme.text },
        ]}
      />
      {isLoading ? <ActivityIndicator color={currentTheme.primary} /> : null}
    </View>
  )
}
