import { useAction } from '@reatom/npm-react'
import { useRouter } from 'expo-router'
import { useRef, useState } from 'react'
import {
  Keyboard,
  ScrollView,
  type ScrollViewInstance,
  Text,
  type TextInputInstance,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { signIn } from 'entities/auth'
import { getErrorMessage } from 'shared/lib/error-utils'
import { showToast } from 'shared/model'
import { KeyboardInsetPadding } from 'shared/ui'
import { FormFieldScrollProvider, useKeyboardFieldScroll } from 'shared/ui/form'
import { INSET_SYNC_LATERAL_EDGES, InsetSyncView } from 'shared/ui/inset-sync'
import { useTheme } from 'shared/ui/theme'
import { useAndroidAutofillRemountKey } from '../lib/useAndroidAutofillRemountKey'
import { AdminLoginField } from './AdminLoginField'
import { AdminLoginSubmitButton } from './AdminLoginSubmitButton'
import { styles } from './styles'

const LOGIN_SUCCESS_MESSAGE = 'Вход выполнен'
const MORE_ROUTE = '/more'

export const AdminLoginScreen = () => {
  const router = useRouter()
  const signInAction = useAction(signIn)
  const setToast = useAction(showToast)
  const { currentTheme } = useTheme()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<null | string>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const passwordInputRef = useRef<TextInputInstance>(null)
  const scrollRef = useRef<null | ScrollViewInstance>(null)
  const { listProps, scrollFieldIntoView } = useKeyboardFieldScroll(scrollRef)
  const autofillRemountKey = useAndroidAutofillRemountKey()

  const canSubmit = username.trim().length > 0 && password.length > 0 && !isSubmitting

  const handleSubmit = async () => {
    setError(null)
    setIsSubmitting(true)

    try {
      await signInAction({ password, username: username.trim() })
      // Dismiss the IME before leaving: the parked-at-bottom contract keeps the next screen's chrome under the keyboard.
      Keyboard.dismiss()
      setToast(LOGIN_SUCCESS_MESSAGE)
      router.replace(MORE_ROUTE)
    } catch (submitError) {
      setError(getErrorMessage(submitError))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <InsetSyncView edges={INSET_SYNC_LATERAL_EDGES}>
      <SafeAreaView
        edges={['bottom']}
        style={[styles.container, { backgroundColor: currentTheme.background }]}
      >
        <ScrollView
          ref={scrollRef}
          {...listProps}
          keyboardDismissMode='on-drag'
          keyboardShouldPersistTaps='handled'
          contentContainerStyle={styles.content}
        >
          <FormFieldScrollProvider value={scrollFieldIntoView}>
            <KeyboardInsetPadding>
              <Text style={[styles.title, { color: currentTheme.text }]}>
                Вход в интерфейс администратора
              </Text>
              <Text style={[styles.subtitle, { color: currentTheme.textMuted }]}>
                Введите учётные данные, выданные администратором сервера.
              </Text>

              {error ? (
                <View style={styles.errorBanner}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}

              <View key={`username-${autofillRemountKey}`}>
                <AdminLoginField
                  autoFocus
                  value={username}
                  placeholder='admin'
                  returnKeyType='next'
                  autoComplete='username'
                  label='Имя пользователя'
                  importantForAutofill='yes'
                  textContentType='username'
                  onChangeText={setUsername}
                  onSubmitEditing={() => passwordInputRef.current?.focus()}
                />
              </View>
              <View key={`password-${autofillRemountKey}`}>
                <AdminLoginField
                  label='Пароль'
                  secureTextEntry
                  value={password}
                  returnKeyType='go'
                  placeholder='••••••••'
                  textContentType='password'
                  importantForAutofill='yes'
                  onChangeText={setPassword}
                  inputRef={passwordInputRef}
                  autoComplete='current-password'
                  onSubmitEditing={() => canSubmit && void handleSubmit()}
                />
              </View>

              <AdminLoginSubmitButton
                canSubmit={canSubmit}
                isSubmitting={isSubmitting}
                onPress={() => void handleSubmit()}
              />
            </KeyboardInsetPadding>
          </FormFieldScrollProvider>
        </ScrollView>
      </SafeAreaView>
    </InsetSyncView>
  )
}
