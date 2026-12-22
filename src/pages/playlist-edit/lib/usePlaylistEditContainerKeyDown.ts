import { useCallback } from 'react'
import { isDragKeyEvent } from './dragKeyEvent'
import { PLAYLIST_EDIT_STOPS_PER_ROW } from './usePlaylistEditDragFocus'

const ENTER_KEY = 'Enter'

/**
 * List container keydown wrapper: active drag owns arrows/Enter/Escape first,
 * then an Enter on the roved drag-handle stop enters drag mode, else the
 * shared roving key handler runs.
 * @param params - Focus/drag state and fallback handler.
 * @param params.enterDragMode - Starts drag mode for a sermon id.
 * @param params.focusedIndex - Current roved flat ordinal.
 * @param params.handleDragKey - Active-drag key interceptor.
 * @param params.isHandleFocused - Whether the roved stop is a drag handle.
 * @param params.onRovingKeyDown - Shared roving navigation handler.
 * @param params.sermons - Current ordered sermons.
 * @returns Keydown handler for the list container.
 */
export const usePlaylistEditContainerKeyDown = ({
  enterDragMode,
  focusedIndex,
  handleDragKey,
  isHandleFocused,
  onRovingKeyDown,
  sermons,
}: {
  enterDragMode: (sermonId: string) => void
  focusedIndex: number
  handleDragKey: (event: unknown) => boolean
  isHandleFocused: boolean
  onRovingKeyDown: (event: unknown) => void
  sermons: { id: string }[]
}) =>
  useCallback(
    (event: unknown) => {
      if (handleDragKey(event)) return
      if (isHandleFocused && isDragKeyEvent(event) && event.key === ENTER_KEY) {
        const rowIndex = Math.floor(focusedIndex / PLAYLIST_EDIT_STOPS_PER_ROW)
        const sermon = sermons[rowIndex]
        if (sermon !== undefined) {
          event.preventDefault?.()
          event.stopPropagation?.()
          enterDragMode(sermon.id)
          return
        }
      }
      onRovingKeyDown(event)
    },
    [enterDragMode, focusedIndex, handleDragKey, isHandleFocused, onRovingKeyDown, sermons],
  )
