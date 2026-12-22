import { Platform, Text, View } from 'react-native'
import { useTvModalFocusRole, useTvModalFocusTag } from 'shared/ui'
import { FormField, FormSubmitContext } from 'shared/ui/form'
import { PressableButton } from 'shared/ui/pressable-button'
import { useTheme } from 'shared/ui/theme'
import { useCreateLocalPlaylistForm } from '../lib/useCreateLocalPlaylistForm'
import { playlistFormStyles as styles } from './playlistFormStyles'

const TITLE = 'Новый плейлист'
const NAME_LABEL = 'Название'
const NAME_PLACEHOLDER = 'Например: Проповеди недели'
const CANCEL_LABEL = 'Отмена'
const SUBMIT_LABEL = 'Создать'

// Тело формы создания локального плейлиста: поле названия и действия
// «Отмена» / «Создать». «Создать» недоступна, пока название пустое/пробельное
// или пока создание в полёте (`submitting`). Enter в поле названия отправляет
// форму через `FormSubmitContext`; «Отмена» закрывает без сохранения. На web
// поле получает автофокус при открытии формы.
export const CreateLocalPlaylistForm = ({ onClose }: { onClose: () => void }) => {
  const { currentTheme } = useTheme()
  const setPrimaryRef = useTvModalFocusRole('primary')
  const inputHostTag = useTvModalFocusTag('inputHost')
  const { canSubmit, setTitle, submit, submitting, title } = useCreateLocalPlaylistForm(onClose)
  const isDisabled = !canSubmit || submitting

  return (
    <FormSubmitContext.Provider value={() => void submit()}>
      <View style={styles.container}>
        <Text style={[styles.title, { color: currentTheme.text }]}>{TITLE}</Text>
        <View style={styles.field}>
          <FormField
            value={title}
            label={NAME_LABEL}
            onChangeText={setTitle}
            placeholder={NAME_PLACEHOLDER}
            autoFocus={Platform.OS === 'web'}
          />
        </View>
        <View style={[styles.actions, { borderTopColor: currentTheme.skeleton }]}>
          <PressableButton onPress={onClose} nextFocusUp={inputHostTag} style={styles.actionButton}>
            <Text style={[styles.actionLabel, { color: currentTheme.text }]}>{CANCEL_LABEL}</Text>
          </PressableButton>
          <PressableButton
            ref={setPrimaryRef}
            disabled={isDisabled}
            nextFocusUp={inputHostTag}
            style={styles.actionButton}
            onPress={() => void submit()}
          >
            <Text
              style={[
                styles.actionLabel,
                { color: isDisabled ? currentTheme.textMuted : currentTheme.primary },
              ]}
            >
              {SUBMIT_LABEL}
            </Text>
          </PressableButton>
        </View>
      </View>
    </FormSubmitContext.Provider>
  )
}
