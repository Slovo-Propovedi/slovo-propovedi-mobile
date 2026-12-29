import { useAction } from '@reatom/npm-react'
import { useRouter } from 'expo-router'
import { useState } from 'react'
import { preachersApi } from 'shared/api'
import { showToast } from 'shared/model'
import { reportError } from 'shared/model/error-dialog'
import { ConfirmDialog } from 'shared/ui/confirm-dialog'
import { COLORS } from 'shared/ui/theme'

const DELETE_TITLE = 'Удалить проповедника?'
const DELETE_CONFIRM_LABEL = 'Удалить'
const DELETING_LABEL = 'Удаление…'
const DELETE_SUCCESS_MESSAGE = 'Проповедник удалён'
const DELETE_ERROR_MESSAGE = 'Не удалось удалить проповедника'

// Подтверждение удаления проповедника в редакторе: DELETE и возврат в каталог.
// Кнопка удаления живёт в шапке (useAdminFormHeader). Связи с проповедями
// расвязываются на сервере, сами проповеди остаются.
export const PreacherDeleteAction = ({
  id,
  name,
  onClose,
  visible,
}: {
  id: string
  name: string
  onClose: () => void
  visible: boolean
}) => {
  const router = useRouter()
  const showToastAction = useAction(showToast)
  const [isDeleting, setIsDeleting] = useState(false)

  const handleDelete = async () => {
    onClose()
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
    <ConfirmDialog
      visible={visible}
      onCancel={onClose}
      title={DELETE_TITLE}
      titleColor={COLORS.error}
      confirmColor={COLORS.error}
      onConfirm={() => void handleDelete()}
      confirmText={isDeleting ? DELETING_LABEL : DELETE_CONFIRM_LABEL}
      message={`Проповедник «${name}» будет удалён. Проповеди не удаляются — связи с ними расвязываются.`}
    />
  )
}
