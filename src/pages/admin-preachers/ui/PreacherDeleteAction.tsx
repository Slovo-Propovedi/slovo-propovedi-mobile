import Ionicons from '@expo/vector-icons/Ionicons'
import { useAction } from '@reatom/npm-react'
import { useRouter } from 'expo-router'
import { useState } from 'react'
import { Text } from 'react-native'
import { preachersApi } from 'shared/api'
import { showToast } from 'shared/model'
import { reportError } from 'shared/model/error-dialog'
import { ConfirmDialog } from 'shared/ui/confirm-dialog'
import { useTheme } from 'shared/ui/theme'
import { TouchableItem } from 'shared/ui/touchable-item'
import { styles } from './styles'

const DELETE_LABEL = 'Удалить проповедника'
const DELETE_TITLE = 'Удалить проповедника?'
const DELETE_CONFIRM_LABEL = 'Удалить'
const DELETING_LABEL = 'Удаление…'
const DELETE_SUCCESS_MESSAGE = 'Проповедник удалён'
const DELETE_ERROR_MESSAGE = 'Не удалось удалить проповедника'

// Удаление проповедника из редактора: подтверждение, DELETE и возврат в каталог.
// Связи с проповедями расвязываются на сервере, сами проповеди остаются.
export const PreacherDeleteAction = ({ id, name }: { id: string; name: string }) => {
  const router = useRouter()
  const { currentTheme } = useTheme()
  const showToastAction = useAction(showToast)
  const [isOpen, setIsOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const handleDelete = async () => {
    setIsOpen(false)
    setIsDeleting(true)
    try {
      await preachersApi.getPreachers().preacherControllerRemove(id)
      showToastAction(DELETE_SUCCESS_MESSAGE)
      router.back()
    } catch (error) {
      reportError(error, DELETE_ERROR_MESSAGE)
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <>
      <TouchableItem
        onPress={() => setIsOpen(true)}
        accessibilityLabel={DELETE_LABEL}
        style={[styles.deleteButton, { backgroundColor: currentTheme.surface }]}
      >
        <Ionicons size={18} name='trash-outline' color={currentTheme.primary} />
        <Text style={[styles.deleteLabel, { color: currentTheme.primary }]}>{DELETE_LABEL}</Text>
      </TouchableItem>
      <ConfirmDialog
        visible={isOpen}
        title={DELETE_TITLE}
        onCancel={() => setIsOpen(false)}
        onConfirm={() => void handleDelete()}
        confirmText={isDeleting ? DELETING_LABEL : DELETE_CONFIRM_LABEL}
        message={`Проповедник «${name}» будет удалён. Проповеди не удаляются — связи с ними расвязываются.`}
      />
    </>
  )
}
