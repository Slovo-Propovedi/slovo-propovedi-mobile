import Ionicons from '@expo/vector-icons/Ionicons'
import { type FocusEvent } from 'react-native'
import { ListItemBase } from 'entities/list-item'
import { sermonSubtitle } from 'entities/sermon'
import { type ListFocusGate } from 'shared/lib/list-navigation'
import { type SermonShape } from 'shared/model'
import { IconButton } from 'shared/ui/icon-button'
import { COLORS } from 'shared/ui/theme'
import {
  PLAYLIST_EDIT_DELETE_STOP,
  PLAYLIST_EDIT_HANDLE_STOP,
} from '../lib/usePlaylistEditDragFocus'

const DRAG_LABEL = 'Переместить проповедь'
const DELETE_LABEL = 'Удалить проповедь из плейлиста'
const DELETE_ICON_SIZE = 20

// Строка проповеди на экране редактирования плейлиста: бегущее однострочное
// название, подпись «проповедник · ссылка на Писание» (паритет с админ-экранами
// раздела), кнопка удаления слева от drag-ручки и сама ручка. Тап и long-press
// по телу строки ничего не делают; Enter/OK на ручке включает клавиатурный
// drag-режим.
export const PlaylistEditSermonRow = ({
  drag,
  isActive,
  item,
  listFocus,
  onDelete,
  onDragHandlePress,
}: {
  drag: () => void
  isActive: boolean
  item: SermonShape
  listFocus?: ListFocusGate
  onDelete?: () => void
  onDragHandlePress?: () => void
}) => {
  // memberStops index is the flat stop ordinal minus the row stop itself.
  const deleteStop = listFocus?.memberStops?.[PLAYLIST_EDIT_DELETE_STOP - 1]
  const dragHandleFocus = listFocus?.memberStops?.[PLAYLIST_EDIT_HANDLE_STOP - 1]
  const handleDeleteFocus =
    deleteStop === undefined
      ? undefined
      : (event: FocusEvent) => {
          // A native member-stop focus must not bubble into the row stop and
          // overwrite its tracked ordinal.
          if (deleteStop.native != null) event?.stopPropagation?.()
          deleteStop.onFocus?.()
        }
  const deleteButton = onDelete ? (
    <IconButton
      onPress={onDelete}
      ref={deleteStop?.ref}
      onBlur={deleteStop?.onBlur}
      tabIndex={deleteStop?.tabIndex}
      {...deleteStop?.native}
      onFocus={handleDeleteFocus}
      accessibilityLabel={DELETE_LABEL}
      Icon={<Ionicons name='trash-outline' color={COLORS.error} size={DELETE_ICON_SIZE} />}
    />
  ) : undefined

  return (
    <ListItemBase
      drag={drag}
      movingTitle
      variant='surface'
      title={item.title}
      isActive={isActive}
      right={deleteButton}
      listFocus={listFocus}
      dragLabel={DRAG_LABEL}
      onPress={() => undefined}
      subtitle={sermonSubtitle(item)}
      dragHandleFocus={dragHandleFocus}
      onDragHandlePress={onDragHandlePress}
    />
  )
}
