import { Text, View } from 'react-native'
import { useTvModalFocusRole } from 'shared/ui'
import { ConfirmDialogButton } from 'shared/ui/confirm-dialog'
import { PressableButton } from 'shared/ui/pressable-button'
import { useTheme } from 'shared/ui/theme'
import { updateDialogStyles as styles } from './updateDialogStyles'

const CONFIRM_TEXT = 'Обновить'
const CANCEL_TEXT = 'Не обновлять'
const RELEASES_LINK_TEXT = 'Все версии обновлений'

export const UpdateDialogConfirm = ({
  latestVersion,
  onCancel,
  onConfirm,
  onOpenReleases,
}: {
  latestVersion: null | string
  onCancel: () => void
  onConfirm: () => void
  onOpenReleases: () => void
}) => {
  const { currentTheme } = useTheme()
  const setPrimaryRef = useTvModalFocusRole('primary')

  return (
    <>
      <Text style={[styles.message, { color: currentTheme.text }]}>
        Версия {latestVersion ?? ''} доступна для установки
      </Text>
      <View style={styles.buttons}>
        <ConfirmDialogButton
          isConfirm
          ref={setPrimaryRef}
          text={CONFIRM_TEXT}
          onPress={onConfirm}
          color={currentTheme.primary}
        />
        <ConfirmDialogButton text={CANCEL_TEXT} onPress={onCancel} />
      </View>
      <PressableButton accessibilityRole='link' onPress={onOpenReleases} style={styles.linkButton}>
        <Text style={[styles.link, { color: currentTheme.primary }]}>{RELEASES_LINK_TEXT}</Text>
      </PressableButton>
    </>
  )
}
