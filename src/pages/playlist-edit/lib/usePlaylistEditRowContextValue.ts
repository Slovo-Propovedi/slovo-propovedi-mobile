import { useCallback, useMemo, useRef } from 'react'
import { type ListFocusGate } from 'shared/lib/list-navigation'
import { type SermonShape } from 'shared/model'
import { type PlaylistEditRowContextValue } from '../ui/PlaylistEditRowContext'

/**
 * Builds the row context value consumed by the drag list's rows. The gate
 * factory reads the latest focus/sermon refs through stable callbacks and the
 * memo keys on the focus snapshot and order, so rows re-render on focus or
 * order changes but not while typing in the title field.
 * @param params - Focus/drag state and row actions.
 * @param params.dragModeId - Actively dragged sermon id, or null.
 * @param params.exitDragMode - Leaves drag mode.
 * @param params.focusKey - Serialized focus snapshot that invalidates gates.
 * @param params.getRowFocus - Row gate factory of the roving model.
 * @param params.onRemoveSermon - Opens the removal confirmation.
 * @param params.sermons - Current ordered sermons.
 * @param params.toggleDragMode - Toggles drag mode for a sermon id.
 * @returns Context value for the list rows.
 */
export const usePlaylistEditRowContextValue = ({
  dragModeId,
  exitDragMode,
  focusKey,
  getRowFocus,
  onRemoveSermon,
  sermons,
  toggleDragMode,
}: {
  dragModeId: null | string
  exitDragMode: () => void
  focusKey: string
  getRowFocus: (rowIndex: number) => ListFocusGate | undefined
  onRemoveSermon: (sermon: SermonShape) => void
  sermons: SermonShape[]
  toggleDragMode: (sermonId: string) => void
}): PlaylistEditRowContextValue => {
  const getRowFocusRef = useRef(getRowFocus)
  const sermonsRef = useRef(sermons)
  // eslint-disable-next-line react-hooks/refs -- intentional: rows read the latest gate factory when the focus snapshot changes
  getRowFocusRef.current = getRowFocus
  // eslint-disable-next-line react-hooks/refs -- intentional: rows resolve ids against the current order during render
  sermonsRef.current = sermons

  const getRowFocusFor = useCallback((sermonId: string) => {
    const index = sermonsRef.current.findIndex(sermon => sermon.id === sermonId)

    return index < 0 ? undefined : getRowFocusRef.current(index)
  }, [])

  const handleRequestDelete = useCallback(
    (sermon: SermonShape) => {
      exitDragMode()
      onRemoveSermon(sermon)
    },
    [exitDragMode, onRemoveSermon],
  )

  // `focusKey` and `sermons` are change signals for the memoized gate snapshot
  // read through the refs above; they intentionally are not referenced inside.
  return useMemo(
    () => ({
      dragModeId,
      getRowFocusFor,
      onHandlePress: toggleDragMode,
      onRequestDelete: handleRequestDelete,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- focusKey/order rebuild the snapshot consumed via refs
    [dragModeId, focusKey, getRowFocusFor, handleRequestDelete, sermons, toggleDragMode],
  )
}
