import { useCallback, useRef, useState } from 'react'

/**
 * Drag-mode state of the playlist-edit list: the dragged sermon id both as
 * React state and as a synchronous ref (key handlers read it before a render).
 * @returns Active drag id, its ref and enter/exit/toggle/set handlers.
 */
export const usePlaylistEditDragMode = () => {
  const [dragId, setDragId] = useState<null | string>(null)
  const dragModeIdRef = useRef<null | string>(null)

  const setDragMode = useCallback((next: null | string) => {
    dragModeIdRef.current = next
    setDragId(next)
  }, [])

  const enterDragMode = useCallback(
    (sermonId: string) => {
      if (dragModeIdRef.current === sermonId) return
      setDragMode(sermonId)
    },
    [setDragMode],
  )

  const exitDragMode = useCallback(() => {
    if (dragModeIdRef.current === null) return
    setDragMode(null)
  }, [setDragMode])

  const toggleDragMode = useCallback(
    (sermonId: string) => {
      if (dragModeIdRef.current === sermonId) exitDragMode()
      else enterDragMode(sermonId)
    },
    [enterDragMode, exitDragMode],
  )

  return { dragId, dragModeIdRef, enterDragMode, exitDragMode, setDragMode, toggleDragMode }
}
