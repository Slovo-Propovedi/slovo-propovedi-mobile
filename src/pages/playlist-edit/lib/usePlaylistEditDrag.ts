import { useAction, useAtom } from '@reatom/npm-react'
import { useCallback, useEffect, useRef } from 'react'
import { type ListFocusModel } from 'shared/lib/list-navigation'
import { type SermonShape } from 'shared/model'
import { consumeDragKey, isDragKeyEvent } from './dragKeyEvent'
import { moveSermonInOrder } from './moveSermonInOrder'
import { usePlaylistEditDragEffects } from './usePlaylistEditDragEffects'
import { PLAYLIST_EDIT_HANDLE_STOP, PLAYLIST_EDIT_STOPS_PER_ROW } from './usePlaylistEditDragFocus'
import { usePlaylistEditDragMode } from './usePlaylistEditDragMode'

/**
 * Keyboard/D-pad drag mode of the playlist-edit sermon list: handle Enter/OK
 * enters, Up/Down reorder through the same callback as pointer drag, Enter or
 * Escape exits (hardware Back on D-pad exits first — its layer is topmost).
 * @param params - Ordered sermons, reorder callback and list focus model.
 * @param params.listFocusModel - Roving model of the list (focus sync).
 * @param params.onReorder - Same reorder callback the pointer drag calls.
 * @param params.sermons - Current ordered sermons.
 * @returns Drag id, handlers and the list-key interceptor.
 */
export const usePlaylistEditDrag = ({
  listFocusModel,
  onReorder,
  sermons,
}: {
  listFocusModel: ListFocusModel
  onReorder: (next: SermonShape[]) => void
  sermons: SermonShape[]
}) => {
  const { dragId, dragModeIdRef, enterDragMode, exitDragMode, setDragMode, toggleDragMode } =
    usePlaylistEditDragMode()
  const [isEntered] = useAtom(listFocusModel.enteredAtom)
  const trackFocusedOrdinal = useAction(listFocusModel.trackFocusedOrdinal)
  const pendingFocusIdRef = useRef<null | string>(null)
  const sermonsRef = useRef(sermons)
  const onReorderRef = useRef(onReorder)
  useEffect(() => {
    sermonsRef.current = sermons
    onReorderRef.current = onReorder
  })

  const moveActive = useCallback(
    (direction: 'down' | 'up') => {
      const activeId = dragModeIdRef.current
      if (activeId === null) return
      const { missing, next } = moveSermonInOrder(sermonsRef.current, activeId, direction)
      if (missing) {
        setDragMode(null)
        return
      }
      if (next === null) return
      pendingFocusIdRef.current = activeId
      onReorderRef.current(next)
    },
    [dragModeIdRef, setDragMode],
  )

  // Drop removed items from drag mode, keep the rove on the moved handle after
  // a reorder, and cancel drag when the list is left.
  useEffect(() => {
    const activeId = dragModeIdRef.current
    const isRemoved = activeId !== null && !sermons.some(sermon => sermon.id === activeId)
    const isLeft = !isEntered && activeId !== null
    if (isRemoved || isLeft) setDragMode(null)

    const pendingId = pendingFocusIdRef.current
    if (pendingId === null) return
    pendingFocusIdRef.current = null
    const index = sermons.findIndex(sermon => sermon.id === pendingId)
    if (index >= 0)
      trackFocusedOrdinal(index * PLAYLIST_EDIT_STOPS_PER_ROW + PLAYLIST_EDIT_HANDLE_STOP)
  }, [dragModeIdRef, isEntered, sermons, setDragMode, trackFocusedOrdinal])

  const handleDragKey = useCallback(
    (event: unknown): boolean => {
      if (dragModeIdRef.current === null || !isDragKeyEvent(event)) return false
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        consumeDragKey(event)
        moveActive(event.key === 'ArrowUp' ? 'up' : 'down')
        return true
      }
      if (event.key === 'Enter' || event.key === 'Escape') {
        consumeDragKey(event)
        exitDragMode()
        return true
      }
      return false
    },
    [dragModeIdRef, exitDragMode, moveActive],
  )
  usePlaylistEditDragEffects({
    dragModeId: dragId,
    dragModeIdRef,
    exitDragMode,
    handleDragKey,
    moveActive,
  })

  return {
    dragModeId: dragId,
    enterDragMode,
    exitDragMode,
    handleDragKey,
    moveActive,
    toggleDragMode,
  }
}
