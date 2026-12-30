import { Stack } from 'expo-router'
import { useRef, useState } from 'react'
import { ScrollView, type ScrollViewInstance, Text } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useRequireAdminRole } from 'entities/auth'
import { withBottomInset } from 'shared/lib/utils/withBottomInset'
import { AdminContentSkeleton, EmptyState, KeyboardInsetPadding } from 'shared/ui'
import { ConfirmDialog } from 'shared/ui/confirm-dialog'
import { useKeyboardFieldScroll } from 'shared/ui/form'
import { INSET_SYNC_LATERAL_EDGES, InsetSyncView } from 'shared/ui/inset-sync'
import { useTheme } from 'shared/ui/theme'
import { useAddInstance } from '../lib/useAddInstance'
import { useInvidiousInstancesAdmin } from '../lib/useInvidiousInstancesAdmin'
import { useInvidiousSaveHeader } from '../lib/useInvidiousSaveHeader'
import { InvidiousAddRow } from './InvidiousAddRow'
import { InvidiousInstanceRow } from './InvidiousInstanceRow'
import { styles } from './styles'

const TITLE = 'Источники импорта'
const HINT = 'Invidious-инстансы, которые предлагаются при импорте проповеди.'
const DELETE_LABEL = 'Удалить'
const DELETE_TITLE = 'Удалить инстанс?'
const EMPTY_MESSAGE = 'Источников пока нет'
const LOAD_ERROR_MESSAGE = 'Не удалось загрузить источники импорта'

// Управление админ-списком Invidious-инстансов: список приходит с бэкенда,
// добавление сразу сохраняется (после проверки API), удаление — локально до
// нажатия «Сохранить» (полная замена через PUT).
export const AdminInvidiousScreen = () => {
  useRequireAdminRole()
  const insets = useSafeAreaInsets()
  const { currentTheme } = useTheme()
  const { addAndSave, instances, isDirty, isLoading, isSaving, loadFailed, removeUrl, save } =
    useInvidiousInstancesAdmin()
  const { draft, handleAdd, isValidating, setDraft } = useAddInstance({ addAndSave, instances })
  const [pendingRemoval, setPendingRemoval] = useState<null | string>(null)
  const scrollRef = useRef<null | ScrollViewInstance>(null)
  const { listProps, scrollFieldIntoView } = useKeyboardFieldScroll(scrollRef)
  const headerOptions = useInvidiousSaveHeader({
    isDirty,
    isSaving,
    onSave: () => void save(),
  })

  const handleConfirmRemoval = () => {
    if (pendingRemoval) removeUrl(pendingRemoval)
    setPendingRemoval(null)
  }

  return (
    <InsetSyncView edges={INSET_SYNC_LATERAL_EDGES}>
      <Stack.Screen options={headerOptions} />
      <ScrollView
        ref={scrollRef}
        {...listProps}
        keyboardDismissMode='on-drag'
        keyboardShouldPersistTaps='handled'
        contentContainerStyle={withBottomInset(styles.content, insets.bottom)}
      >
        <KeyboardInsetPadding>
          <Text style={[styles.title, { color: currentTheme.text }]}>{TITLE}</Text>
          <Text style={[styles.hint, { color: currentTheme.textMuted }]}>{HINT}</Text>
          <InvidiousAddRow
            draft={draft}
            onChangeDraft={setDraft}
            isValidating={isValidating}
            onFocus={scrollFieldIntoView}
            onAdd={() => void handleAdd()}
          />

          {isLoading ? (
            <AdminContentSkeleton />
          ) : loadFailed ? (
            <Text style={[styles.error, { color: currentTheme.textMuted }]}>
              {LOAD_ERROR_MESSAGE}
            </Text>
          ) : instances.length === 0 ? (
            <EmptyState message={EMPTY_MESSAGE} />
          ) : (
            instances.map(url => (
              <InvidiousInstanceRow key={url} url={url} onRemove={() => setPendingRemoval(url)} />
            ))
          )}
        </KeyboardInsetPadding>
      </ScrollView>

      <ConfirmDialog
        title={DELETE_TITLE}
        confirmText={DELETE_LABEL}
        onConfirm={handleConfirmRemoval}
        visible={pendingRemoval !== null}
        onCancel={() => setPendingRemoval(null)}
        message={pendingRemoval ? `Инстанс «${pendingRemoval}» будет удалён после сохранения.` : ''}
      />
    </InsetSyncView>
  )
}
