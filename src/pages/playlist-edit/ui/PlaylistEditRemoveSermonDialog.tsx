import { ConfirmDialog } from 'shared/ui/confirm-dialog'
import { COLORS } from 'shared/ui/theme'

const TITLE = 'Удалить проповедь из плейлиста?'
const MESSAGE = 'Проповедь будет удалена из плейлиста.'
const CONFIRM_TEXT = 'Удалить'
const CANCEL_TEXT = 'Отмена'

/**
 * Confirmation dialog for removing one sermon from the edited playlist.
 * @param props - Dialog props.
 * @param props.onCancel - Dismiss without removing.
 * @param props.onConfirm - Confirm the removal.
 * @param props.visible - Whether the dialog is open.
 */
export const PlaylistEditRemoveSermonDialog = ({
  onCancel,
  onConfirm,
  visible,
}: {
  onCancel: () => void
  onConfirm: () => void
  visible: boolean
}) => (
  <ConfirmDialog
    title={TITLE}
    visible={visible}
    message={MESSAGE}
    onCancel={onCancel}
    onConfirm={onConfirm}
    cancelText={CANCEL_TEXT}
    confirmText={CONFIRM_TEXT}
    confirmColor={COLORS.error}
  />
)
