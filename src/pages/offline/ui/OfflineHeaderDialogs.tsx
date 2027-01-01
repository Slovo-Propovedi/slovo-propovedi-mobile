import { ConfirmDialog } from 'shared/ui/confirm-dialog'
import { ErrorDialog } from 'shared/ui/error-dialog'

const CLEAR_TITLE = 'Очистить офлайн?'
const CLEAR_MESSAGE =
  'Все офлайн-проповеди будут удалены. Для офлайн-прослушивания их нужно добавить заново.'
const CLEAR_CONFIRM_TEXT = 'Очистить'

/**
 * Dialogs of the offline header menu: the clear-cache confirmation and the
 * error dialog of a failed clear.
 * @param props - Dialog state and callbacks.
 * @param props.detail - Error detail shown in the error dialog.
 * @param props.dismissError - Dismisses the error dialog.
 * @param props.errorMessage - Error message; the error dialog is visible when non-null.
 * @param props.isClearVisible - Whether the clear confirmation is visible.
 * @param props.onCancelClear - Cancels the clear confirmation.
 * @param props.onConfirmClear - Confirms the clear.
 */
export const OfflineHeaderDialogs = ({
  detail,
  dismissError,
  errorMessage,
  isClearVisible,
  onCancelClear,
  onConfirmClear,
}: {
  detail: string
  dismissError: () => void
  errorMessage: null | string
  isClearVisible: boolean
  onCancelClear: () => void
  onConfirmClear: () => void
}) => (
  <>
    <ConfirmDialog
      title={CLEAR_TITLE}
      message={CLEAR_MESSAGE}
      visible={isClearVisible}
      onCancel={onCancelClear}
      onConfirm={onConfirmClear}
      confirmText={CLEAR_CONFIRM_TEXT}
    />

    <ErrorDialog
      detail={detail}
      onDismiss={dismissError}
      message={errorMessage || ''}
      visible={errorMessage !== null}
    />
  </>
)
