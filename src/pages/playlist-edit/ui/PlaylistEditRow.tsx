import { type RenderItemParams } from 'react-native-draggable-flatlist'
import { type SermonShape } from 'shared/model'
import { usePlaylistEditRowContext } from './PlaylistEditRowContext'
import { PlaylistEditSermonRow } from './PlaylistEditSermonRow'

/**
 * DraggableFlatList item wrapper of the edit screen: resolves the row's focus
 * gate and wires delete/keyboard-drag callbacks from the row context.
 * @param params - DraggableFlatList render params.
 * @param params.drag - Pointer drag starter of the row.
 * @param params.isActive - Whether the pointer drag is active on this row.
 * @param params.item - Sermon snapshot of the row.
 */
export const PlaylistEditRow = ({ drag, isActive, item }: RenderItemParams<SermonShape>) => {
  const context = usePlaylistEditRowContext()
  const isDragActive = context.dragModeId === item.id

  return (
    <PlaylistEditSermonRow
      drag={drag}
      item={item}
      isActive={isActive || isDragActive}
      listFocus={context.getRowFocusFor(item.id)}
      onDelete={() => context.onRequestDelete(item)}
      onDragHandlePress={() => context.onHandlePress(item.id)}
    />
  )
}
