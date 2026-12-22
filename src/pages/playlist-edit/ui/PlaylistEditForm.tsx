import { useRouter } from 'expo-router'
import { useCallback, useState } from 'react'
import { Text, View } from 'react-native'
import { LocalPlaylistDeleteDialog, useLocalPlaylistDelete } from 'features/local-playlist-form'
import { type LocalPlaylistData } from 'entities/playlist'
import { type SermonShape } from 'shared/model'
import { FormField, FormSubmitContext } from 'shared/ui/form'
import { useTheme } from 'shared/ui/theme'
import { usePlaylistDisplaySermons } from '../lib/usePlaylistDisplaySermons'
import { usePlaylistEditForm } from '../lib/usePlaylistEditForm'
import { usePlaylistEditHeader } from '../lib/usePlaylistEditHeader'
import { PlaylistEditDragList } from './PlaylistEditDragList'
import { PlaylistEditRemoveSermonDialog } from './PlaylistEditRemoveSermonDialog'
import { styles } from './styles'

const NAME_LABEL = 'Название'

const countTitle = (count: number) => `Проповеди (${count})`

// Тело экрана редактирования локального плейлиста: переименование (Enter в поле
// названия отправляет ту же `save`, что и галочка в шапке), drag-список
// проповедей с удалением строк и перестановкой, удаление плейлиста в шапке.
export const PlaylistEditForm = ({ playlist }: { playlist: LocalPlaylistData }) => {
  const { currentTheme } = useTheme()
  const router = useRouter()
  const displaySermons = usePlaylistDisplaySermons(playlist)
  const { canSave, orderedSermons, removeSermon, save, setTitle, setUserOrder, title } =
    usePlaylistEditForm(playlist, displaySermons)
  const handleSave = useCallback(() => void save(), [save])
  const handleDeleted = useCallback(
    () => (router.canGoBack() ? router.back() : router.navigate('/listen')),
    [router],
  )
  const { cancelDelete, confirmDelete, isDeleteOpen, requestDelete } =
    useLocalPlaylistDelete(handleDeleted)
  const handleDeletePlaylist = useCallback(
    () => requestDelete(playlist.id),
    [playlist.id, requestDelete],
  )
  usePlaylistEditHeader({ canSave, onDelete: handleDeletePlaylist, onSave: handleSave })

  const [pendingRemove, setPendingRemove] = useState<null | SermonShape>(null)
  const requestRemove = useCallback((sermon: SermonShape) => setPendingRemove(sermon), [])
  const cancelRemove = useCallback(() => setPendingRemove(null), [])
  const confirmRemove = useCallback(() => {
    if (pendingRemove === null) return
    const target = pendingRemove
    setPendingRemove(null)
    void removeSermon(target)
  }, [pendingRemove, removeSermon])

  return (
    <FormSubmitContext.Provider value={() => void save()}>
      <PlaylistEditDragList
        sermons={orderedSermons}
        onReorder={setUserOrder}
        onRemoveSermon={requestRemove}
        header={
          <View>
            <View style={styles.field}>
              <FormField value={title} label={NAME_LABEL} onChangeText={setTitle} />
            </View>
            <Text style={[styles.count, { color: currentTheme.text }]}>
              {countTitle(orderedSermons.length)}
            </Text>
          </View>
        }
      />
      <LocalPlaylistDeleteDialog
        visible={isDeleteOpen}
        onCancel={cancelDelete}
        onConfirm={() => void confirmDelete()}
      />
      <PlaylistEditRemoveSermonDialog
        onCancel={cancelRemove}
        onConfirm={confirmRemove}
        visible={pendingRemove !== null}
      />
    </FormSubmitContext.Provider>
  )
}
