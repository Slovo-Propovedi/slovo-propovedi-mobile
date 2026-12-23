import { StyleSheet, Text, View } from 'react-native'
import { type AudioPlayerData, type SermonData } from 'entities/sermon'
import { ModalHeader } from 'shared/ui'
import { Modal } from 'shared/ui/modal'
import { MODAL_MIN_WIDTH } from 'shared/ui/modal.styles'
import { FONT_SIZES, INDENTS, useTheme } from 'shared/ui/theme'
import { ReplacePlaybackActions } from './ReplacePlaybackActions'
import { ReplaceSermonRow } from './ReplaceSermonRow'

const TITLE = 'Заменить текущее воспроизведение?'
const CURRENT_LABEL = 'заменить:'
const NEW_LABEL = 'на:'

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
        <ModalHeader title={TITLE} onClose={onCancel} style={styles.header} />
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
        <ReplacePlaybackActions onCancel={onCancel} onConfirm={onConfirm} />
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  container: {
    minWidth: MODAL_MIN_WIDTH,
    paddingBottom: INDENTS.high,
    paddingTop: INDENTS.medium,
  },
  header: { paddingBottom: INDENTS.low, paddingTop: 0 },
  label: {
    fontSize: FONT_SIZES.sm,
    paddingHorizontal: INDENTS.high,
    paddingTop: INDENTS.low,
  },
})
