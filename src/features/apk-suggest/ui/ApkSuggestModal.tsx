import { ConfirmDialog } from 'shared/ui/confirm-dialog'
import { CheckboxField } from 'shared/ui/form'
import { useApkSuggest } from './useApkSuggest'

const TITLE = 'Установить приложение?'
const MESSAGE =
  'Вы открыли веб-версию на Android. Установите приложение — плейлисты и плеер будут под рукой.'
const REMEMBER_TEXT = 'Больше не показывать'
const INSTALL_TEXT = 'Установить'
const CLOSE_TEXT = 'Закрыть'

export const ApkSuggestModal = () => {
  const { close, install, remember, setRemember, visible } = useApkSuggest()

  if (!visible) return null

  return (
    <ConfirmDialog
      visible
      title={TITLE}
      onCancel={close}
      message={MESSAGE}
      onConfirm={install}
      cancelText={CLOSE_TEXT}
      confirmText={INSTALL_TEXT}
    >
      <CheckboxField value={remember} label={REMEMBER_TEXT} onChange={setRemember} />
    </ConfirmDialog>
  )
}
