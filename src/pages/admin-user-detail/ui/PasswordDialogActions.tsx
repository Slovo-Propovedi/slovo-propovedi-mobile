import { ActivityIndicator, Text, View } from 'react-native'
import { useTvModalFocusRole, useTvModalFocusTag, useTvModalInputRoute } from 'shared/ui'
import { COLORS, useTheme } from 'shared/ui/theme'
import { TouchableItem } from 'shared/ui/touchable-item'
import { styles } from './styles'

const SUBMIT_LABEL = 'Сохранить'
const CANCEL_LABEL = 'Отмена'

/**
 * Action row of the password dialog: cancel (gray) and save (primary-filled).
 * Save registers as the modal's primary action so the TV focus scope
 * autofocuses it after the password field and keeps the contrast ring.
 * @param root0 - Actions props.
 * @param root0.isSubmitting - Save is in flight.
 * @param root0.onCancel - Close without saving.
 * @param root0.onSubmit - Save the password.
 */
export const PasswordDialogActions = ({
  isSubmitting,
  onCancel,
  onSubmit,
}: {
  isSubmitting: boolean
  onCancel: () => void
  onSubmit: () => void
}) => {
  const { currentTheme } = useTheme()
  const setPrimaryRef = useTvModalFocusRole('primary')
  const inputTag = useTvModalFocusTag('input')
  const actionInputRoute = useTvModalInputRoute('up')

  return (
    <View style={styles.modalActions}>
      <TouchableItem
        {...actionInputRoute}
        onPress={onCancel}
        nextFocusUp={inputTag}
        style={[styles.modalCancel, { backgroundColor: COLORS.disabled }]}
      >
        <Text style={[styles.actionText, { color: COLORS.black }]}>{CANCEL_LABEL}</Text>
      </TouchableItem>
      <TouchableItem
        {...actionInputRoute}
        onPress={onSubmit}
        ref={setPrimaryRef}
        nextFocusUp={inputTag}
        disabled={isSubmitting}
        focusRingVariant='contrast'
        style={[styles.modalConfirm, { backgroundColor: currentTheme.primary }]}
      >
        {isSubmitting ? (
          <ActivityIndicator color={currentTheme.onPrimary} />
        ) : (
          <Text style={[styles.modalConfirmText, { color: currentTheme.onPrimary }]}>
            {SUBMIT_LABEL}
          </Text>
        )}
      </TouchableItem>
    </View>
  )
}
