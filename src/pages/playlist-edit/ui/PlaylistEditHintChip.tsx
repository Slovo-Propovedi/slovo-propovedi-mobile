import { Platform } from 'react-native'
import { useKeyboardInputSource } from 'shared/lib/focus-visibility'
import { type ListFocusModel } from 'shared/lib/list-navigation'
import { ListFocusHintChip } from 'shared/ui'
import {
  dragModeHints,
  PLAYLIST_EDIT_HANDLE_HINTS,
  PLAYLIST_EDIT_LIST_HINTS,
  resolveDragExitKey,
} from '../lib/playlistEditHints'
import {
  PLAYLIST_EDIT_HANDLE_STOP,
  PLAYLIST_EDIT_STOPS_PER_ROW,
} from '../lib/usePlaylistEditDragFocus'

/**
 * Hint chip of the playlist-edit list: handle-focused idle shows Enter/OK drag
 * start, active drag shows arrows plus the modality-appropriate exit key.
 * @param params - Drag/focus state of the list.
 * @param params.dragModeId - Active dragged sermon id, or null.
 * @param params.focusedIndex - Current roved flat ordinal.
 * @param params.isEntered - Whether the list owns roving focus.
 * @param params.listFocusModel - Focus model of the list.
 */
export const PlaylistEditHintChip = ({
  dragModeId,
  focusedIndex,
  isEntered,
  listFocusModel,
}: {
  dragModeId: null | string
  focusedIndex: number
  isEntered: boolean
  listFocusModel: ListFocusModel
}) => {
  const inputSource = useKeyboardInputSource()
  const exitKey = resolveDragExitKey({ platform: Platform.OS, source: inputSource })
  const isHandleFocused =
    isEntered && focusedIndex % PLAYLIST_EDIT_STOPS_PER_ROW === PLAYLIST_EDIT_HANDLE_STOP
  const hints =
    dragModeId !== null
      ? dragModeHints(exitKey)
      : isHandleFocused
        ? PLAYLIST_EDIT_HANDLE_HINTS
        : PLAYLIST_EDIT_LIST_HINTS

  return (
    <ListFocusHintChip
      tvHints={hints}
      webHints={hints}
      model={listFocusModel}
      forceVisible={dragModeId !== null}
    />
  )
}
