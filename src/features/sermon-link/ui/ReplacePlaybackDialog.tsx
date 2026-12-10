import { StyleSheet, Text, View } from 'react-native'
import { type AudioPlayerData, type SermonData } from 'entities/sermon'
import { Modal } from 'shared/ui/modal'
import { PressableButton } from 'shared/ui/pressable-button'
import { FONT_SIZES, INDENTS, useTheme } from 'shared/ui/theme'
import { ReplaceSermonRow } from './ReplaceSermonRow'

const TITLE = 'Заменить текущее воспроизведение?'
const CURRENT_LABEL = 'заменить:'
const NEW_LABEL = 'на:'
const CONFIRM_TEXT = 'Заменить'
const CANCEL_TEXT = 'Отмена'

/**
 * Подтверждение замены текущего воспроизведения проповедью из ссылки.
 * Показывает обе проповеди — текущую и новую. «Заменить» продолжает выбор
 * плейлиста, «Отмена»/фон только закрывают диалог.
 * @param root0 - Пропсы диалога.
 * @param root0.currentSermon - Играющая сейчас проповедь.
 * @param root0.newSermon - Проповедь из ссылки.
 * @param root0.onConfirm - Подтвердить замену.
 * @param root0.onCancel - Отказаться от замены.
 * @param root0.visible - Открыт ли диалог.
 */
export const ReplacePlaybackDialog = ({
  currentSermon,
  newSermon,
  onCancel,
  onConfirm,
  visible,
}: {
  currentSermon: AudioPlayerData
  newSermon: SermonData
  onCancel: () => void
  onConfirm: () => void
  visible: boolean
}) => {
  const { currentTheme } = useTheme()

  return (
    <Modal visible={visible} onBackdropPress={onCancel}>
      <View style={styles.container}>
        <Text style={[styles.title, { color: currentTheme.text }]}>{TITLE}</Text>
        <Text style={[styles.label, { color: currentTheme.textMuted }]}>{CURRENT_LABEL}</Text>
        <ReplaceSermonRow
          title={currentSermon.title}
          artist={currentSermon.artist}
          artwork={currentSermon.artwork}
        />
        <Text style={[styles.label, { color: currentTheme.textMuted }]}>{NEW_LABEL}</Text>
        <ReplaceSermonRow
          title={newSermon.title}
          artist={newSermon.artist}
          artwork={newSermon.artwork}
        />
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
    paddingBottom: INDENTS.high,
    paddingTop: INDENTS.medium,
  },
  label: {
    fontSize: FONT_SIZES.sm,
    paddingHorizontal: INDENTS.high,
    paddingTop: INDENTS.low,
  },
  title: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    paddingBottom: INDENTS.low,
    paddingHorizontal: INDENTS.high,
    paddingTop: INDENTS.low,
  },
})
