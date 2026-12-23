import { type RefObject, useMemo } from 'react'
import { type ViewInstance } from 'react-native'
import { type SermonData } from 'entities/sermon'
import { type AddToPlaylistBindings } from '../lib/addToPlaylistControls'
import { useAddToPlaylistActionFocus } from '../lib/useAddToPlaylistActionFocus'
import { useAddToPlaylistControls } from '../lib/useAddToPlaylistControls'
import { useMembershipDraft } from '../lib/useMembershipDraft'
import { useSortedPlaylists } from '../lib/useSortedPlaylists'
import { AddToPlaylistBody } from './AddToPlaylistBody'
import { AddToPlaylistFooter } from './AddToPlaylistFooter'
import { PlaylistMembershipList } from './PlaylistMembershipList'

/**
 * Содержимое модалки для одной проповеди: мультивыбор плейлистов по черновику.
 * @param root0 - Пропсы содержимого.
 * @param root0.bindControls - Отдаёт владельцу управление выбором.
 * @param root0.createButtonRef - Ref кнопки «Создать плейлист» (стартовый фокус модалки).
 * @param root0.onClose - Закрыть модалку (после сохранения или отмены).
 * @param root0.renderCreateWrapper - Оборачивает кнопку «Создать плейлист».
 * @param root0.renderRowWrapper - Оборачивает строку плейлиста.
 * @param root0.renderSaveWrapper - Оборачивает кнопку «Сохранить».
 * @param root0.sermon - Проповедь (id для принадлежности, снапшот для добавления).
 */
export const AddSermonToPlaylistContent = ({
  bindControls,
  createButtonRef,
  onClose,
  renderCreateWrapper,
  renderRowWrapper,
  renderSaveWrapper,
  sermon,
}: AddToPlaylistBindings & {
  createButtonRef: RefObject<null | ViewInstance>
  onClose: () => void
  sermon: SermonData
}) => {
  const sermonIds = useMemo(() => [sermon.id], [sermon.id])
  const items = useSortedPlaylists(sermonIds)
  const { isDirty, save, setChecked, toggle, values } = useMembershipDraft(sermon)
  const { cancelButtonRef, cancelKeyDown, createKeyDown, saveButtonRef, saveKeyDown } =
    useAddToPlaylistActionFocus({ createButtonRef, isSaveEnabled: isDirty })

  useAddToPlaylistControls(bindControls, setChecked)

  const handleSave = () => {
    save()
    onClose()
  }

  return (
    <AddToPlaylistBody
      onClose={onClose}
      createKeyDown={createKeyDown}
      createButtonRef={createButtonRef}
      renderCreateWrapper={renderCreateWrapper}
    >
      <PlaylistMembershipList
        items={items}
        values={values}
        onToggle={toggle}
        renderRowWrapper={renderRowWrapper}
      />
      <AddToPlaylistFooter
        onCancel={onClose}
        disabled={!isDirty}
        onSave={handleSave}
        saveKeyDown={saveKeyDown}
        cancelKeyDown={cancelKeyDown}
        saveButtonRef={saveButtonRef}
        cancelButtonRef={cancelButtonRef}
        renderSaveWrapper={renderSaveWrapper}
      />
    </AddToPlaylistBody>
  )
}
