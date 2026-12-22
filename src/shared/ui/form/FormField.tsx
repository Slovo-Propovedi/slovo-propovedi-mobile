import { useEffect, useRef, useState } from 'react'
import { Text, TextInput, type TextInputInstance, type TextInputProps, View } from 'react-native'
import { isDpadNavigationPlatform } from '../../lib/tv/isDpadNavigationPlatform'
import { COLORS } from '../theme/colors'
import { useTheme } from '../theme/ThemeContext/useTheme'
import { useTvModalFocusInputState } from '../tv-modal-focus/tvModalFocusContext'
import { FormFieldInputHost } from './FormFieldInputHost'
import { useFormFieldScroll } from './formFieldScrollContext'
import { formStyles } from './formStyles'
import { useFormSubmit } from './formSubmitContext'
import { useFormFieldTvFocus } from './lib/useFormFieldTvFocus'
import { RequiredAsterisk } from './RequiredAsterisk'

// Текстовое поле формы с подписью и необязательной подсказкой. Обязательное
// поле помечается красной звёздочкой; `invalid` (тронутое пустое обязательное)
// даёт красную рамку поверх состояния фокуса.
export const FormField = ({
  autoComplete,
  autoFocus = false,
  hint,
  invalid = false,
  keyboardType,
  label,
  maxLength,
  multiline = false,
  onBlur,
  onChangeText,
  onFocus,
  placeholder,
  required = false,
  secureTextEntry = false,
  textContentType,
  value,
}: {
  autoComplete?: TextInputProps['autoComplete']
  autoFocus?: boolean
  hint?: string
  invalid?: boolean
  keyboardType?: 'default' | 'email-address' | 'number-pad'
  label: string
  maxLength?: number
  multiline?: boolean
  onBlur?: () => void
  onChangeText: (text: string) => void
  onFocus?: () => void
  placeholder?: string
  required?: boolean
  secureTextEntry?: boolean
  textContentType?: TextInputProps['textContentType']
  value: string
}) => {
  const { currentTheme } = useTheme()
  const [isFocused, setIsFocused] = useState(false)
  const inputRef = useRef<null | TextInputInstance>(null)
  const setInputRef = useFormFieldTvFocus({ inputRef, isFocused })
  const inputFocusState = useTvModalFocusInputState()
  const submitHandler = useFormSubmit()
  const scrollFieldIntoView = useFormFieldScroll()
  useEffect(() => {
    if (inputFocusState === null) return
    const state = inputFocusState
    return () => {
      state.setInputFocused(false)
      state.setKeyUpIgnored(false)
    }
  }, [inputFocusState])
  // Enter отправляет форму только из однострочных полей: в multiline Enter
  // обязан вставлять перенос строки.
  const canSubmitOnEnter = submitHandler !== null && !multiline

  const borderStyle = invalid
    ? { borderColor: COLORS.error, borderWidth: 2 }
    : isFocused
      ? { borderColor: currentTheme.primary, borderWidth: 2 }
      : { borderColor: currentTheme.textMuted, borderWidth: 1 }

  const showInputHost = isDpadNavigationPlatform() && inputFocusState !== null

  const fieldInput = (
    <TextInput
      value={value}
      autoFocus={autoFocus}
      ref={setInputRef}
      multiline={multiline}
      maxLength={maxLength}
      placeholder={placeholder}
      accessibilityLabel={label}
      autoComplete={autoComplete}
      keyboardType={keyboardType}
      onChangeText={onChangeText}
      secureTextEntry={secureTextEntry}
      textContentType={textContentType}
      placeholderTextColor={currentTheme.placeholder}
      returnKeyType={canSubmitOnEnter ? 'done' : undefined}
      onSubmitEditing={canSubmitOnEnter ? submitHandler : undefined}
      onBlur={() => {
        if (inputFocusState !== null) inputFocusState.setInputFocused(false)
        setIsFocused(false)
        onBlur?.()
      }}
      style={[
        formStyles.input,
        multiline && formStyles.inputMultiline,
        { color: currentTheme.text },
        borderStyle,
      ]}
      onFocus={event => {
        if (inputFocusState !== null) inputFocusState.setInputFocused(true)
        setIsFocused(true)
        scrollFieldIntoView?.(event)
        onFocus?.()
      }}
    />
  )

  return (
    <View style={formStyles.field}>
      <Text style={[formStyles.fieldLabel, { color: invalid ? COLORS.error : currentTheme.text }]}>
        {label}
        {required ? <RequiredAsterisk /> : null}
      </Text>
      {showInputHost ? (
        <FormFieldInputHost inputRef={inputRef}>{fieldInput}</FormFieldInputHost>
      ) : (
        fieldInput
      )}
      {hint ? (
        <Text style={[formStyles.hint, { color: currentTheme.textMuted }]}>{hint}</Text>
      ) : null}
    </View>
  )
}
