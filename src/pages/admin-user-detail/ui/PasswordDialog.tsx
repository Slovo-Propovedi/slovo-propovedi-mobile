import { useState } from 'react'
import { Text, View } from 'react-native'
import { passwordError } from 'shared/lib/validation/formValidation'
import { INPUT_LIMITS } from 'shared/lib/validation/inputLimits'
import { ModalHeader } from 'shared/ui'
import { FormField } from 'shared/ui/form'
import { Modal } from 'shared/ui/modal'
import { useTheme } from 'shared/ui/theme'
import { PasswordDialogActions } from './PasswordDialogActions'
import { styles } from './styles'

const TITLE = 'Смена пароля'
const LABEL = 'Новый пароль'
const EMPTY_ERROR = 'Введите новый пароль.'

// Модалка смены пароля: поле нового пароля и подтверждение. Пустой пароль и
// пароль вне границ спецификации блокируются на клиенте (сервер не должен
// получать заведомо неверный запрос).
export const PasswordDialog = ({
  isSubmitting,
  onClose,
  onSubmit,
  visible,
}: {
  isSubmitting: boolean
  onClose: () => void
  onSubmit: (password: string) => Promise<boolean>
  visible: boolean
}) => {
  const { currentTheme } = useTheme()
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const close = () => {
    setPassword('')
    setError('')
    onClose()
  }

  const submit = async () => {
    // The password is an opaque credential: do not trim it before submission or
    // validation. Only an all-whitespace value is treated as empty.
    const value = password
    if (value.trim() === '') {
      setError(EMPTY_ERROR)
      return
    }

    const lengthError = passwordError(value)
    if (lengthError !== '') {
      setError(lengthError)
      return
    }

    if (await onSubmit(value)) close()
  }

  return (
    <Modal visible={visible} onBackdropPress={close}>
      <View style={styles.modalBody}>
        <ModalHeader isFlush title={TITLE} onClose={close} style={styles.modalHeader} />
        <FormField
          label={LABEL}
          secureTextEntry
          value={password}
          maxLength={INPUT_LIMITS.user.passwordMax}
          onChangeText={text => {
            setPassword(text)
            setError('')
          }}
        />
        {error ? (
          <Text style={[styles.statLabel, { color: currentTheme.primary }]}>{error}</Text>
        ) : null}
        <PasswordDialogActions
          onCancel={close}
          isSubmitting={isSubmitting}
          onSubmit={() => void submit()}
        />
      </View>
    </Modal>
  )
}
