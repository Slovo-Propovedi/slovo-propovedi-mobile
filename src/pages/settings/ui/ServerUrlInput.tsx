import { useState } from 'react'
import { Platform, TextInput, View } from 'react-native'
import { FocusRing, getFocusRingRadius, webNoFocusOutlineStyle } from 'shared/ui'
import { useFormFieldScroll } from 'shared/ui/form'
import { useTheme } from 'shared/ui/theme'
import { styles } from './ServerUrlSettings.styles'

const URL_PLACEHOLDER = 'https://api.example.com'

// URL-поле формы сервера: на web подавляет браузерный outline и рисует общее
// кольцо фокуса (как у полей поиска и кнопок); на iOS остаётся системный фокус.
export const ServerUrlInput = ({
  onChangeText,
  value,
}: {
  onChangeText: (value: string) => void
  value: string
}) => {
  const { currentTheme } = useTheme()
  const scrollFieldIntoView = useFormFieldScroll()
  const [isFocused, setIsFocused] = useState(false)

  return (
    <View style={styles.field}>
      <TextInput
        value={value}
        keyboardType='url'
        autoCorrect={false}
        autoCapitalize='none'
        onChangeText={onChangeText}
        placeholder={URL_PLACEHOLDER}
        onBlur={() => setIsFocused(false)}
        placeholderTextColor={currentTheme.textMuted}
        onFocus={event => {
          setIsFocused(true)
          scrollFieldIntoView?.(event)
        }}
        style={[
          styles.input,
          Platform.OS === 'web' && webNoFocusOutlineStyle,
          {
            borderColor: currentTheme.textMuted,
            color: currentTheme.text,
          },
        ]}
      />
      {Platform.OS !== 'ios' && isFocused ? (
        <FocusRing radius={getFocusRingRadius(styles.input)} />
      ) : null}
    </View>
  )
}
