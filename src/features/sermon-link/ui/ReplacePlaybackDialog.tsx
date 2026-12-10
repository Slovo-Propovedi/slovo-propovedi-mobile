import { StyleSheet, Text, View } from 'react-native'
import { Modal } from 'shared/ui/modal'
import { PressableButton } from 'shared/ui/pressable-button'
import { FONT_SIZES, INDENTS, useTheme } from 'shared/ui/theme'

const TITLE = 'Заменить текущее воспроизведение?'
const CONFIRM_TEXT = 'Заменить'
const CANCEL_TEXT = 'Отмена'

/**
 * Подтверждение замены текущего воспроизведения проповедью из ссылки.
 * «Заменить» запускает новую проповедь, «Отмена»/фон только закрывают диалог.
 * @param root0 - Пропсы диалога.
 * @param root0.visible - Открыт ли диалог.
 * @param root0.onConfirm - Заменить текущее воспроизведение.
 * @param root0.onCancel - Отказаться от замены.
 */
export const ReplacePlaybackDialog = ({
  onCancel,
  onConfirm,
  visible,
}: {
  onCancel: () => void
  onConfirm: () => void
  visible: boolean
}) => {
  const { currentTheme } = useTheme()

  return (
    <Modal visible={visible} onBackdropPress={onCancel}>
      <View style={styles.container}>
        <Text style={[styles.title, { color: currentTheme.text }]}>{TITLE}</Text>
        <View style={[styles.actions, { borderTopColor: currentTheme.skeleton }]}>
          <PressableButton onPress={onCancel} style={styles.action}>
            <Text style={[styles.actionText, { color: currentTheme.text }]}>{CANCEL_TEXT}</Text>
          </PressableButton>
          <PressableButton onPress={onConfirm} style={[styles.action, styles.confirm]}>
            <Text style={[styles.actionText, { color: currentTheme.primary }]}>{CONFIRM_TEXT}</Text>
          </PressableButton>
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  action: {
    alignItems: 'center',
    flex: 1,
    padding: INDENTS.medium,
  },
  actions: {
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
  },
  actionText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },
  confirm: {
    borderLeftColor: 'transparent',
    borderLeftWidth: StyleSheet.hairlineWidth,
  },
  container: {
    minWidth: '100%',
    paddingTop: INDENTS.medium,
  },
  title: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    paddingBottom: INDENTS.medium,
    paddingHorizontal: INDENTS.high,
    paddingTop: INDENTS.low,
  },
})
