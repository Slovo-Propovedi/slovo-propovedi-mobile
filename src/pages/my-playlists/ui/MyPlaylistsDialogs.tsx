import { CreateLocalPlaylistModal, LocalPlaylistDeleteDialog } from 'features/local-playlist-form'

// Модалка создания и диалог удаления локального плейлиста — соседние оверлеи
// экрана «Мои плейлисты».
export const MyPlaylistsDialogs = ({
  isCreateVisible,
  isDeleteOpen,
  onCancelDelete,
  onCloseCreate,
  onConfirmDelete,
}: {
  isCreateVisible: boolean
  isDeleteOpen: boolean
  onCancelDelete: () => void
  onCloseCreate: () => void
  onConfirmDelete: () => void
}) => (
  <>
    <CreateLocalPlaylistModal onClose={onCloseCreate} visible={isCreateVisible} />
    <LocalPlaylistDeleteDialog
      visible={isDeleteOpen}
      onCancel={onCancelDelete}
      onConfirm={onConfirmDelete}
    />
  </>
)
