import { type RefObject, useCallback, useEffect } from 'react'
import { BackHandler, Platform, type TVRemoteEvent } from 'react-native'
import { isDpadNavigationPlatform, useTVKeyEvents } from 'shared/lib/tv'

const KEY_ACTION_UP = 1
const UP_EVENTS = new Set(['longUp', 'up'])
const DOWN_EVENTS = new Set(['down', 'longDown'])

/**
 * Platform listeners of an active keyboard/D-pad drag: web window capture for
 * arrows/Enter/Escape, Android hardware Back as topmost layer and TV remote
 * Up/Down reorder events.
 * @param params - Drag state and handlers.
 * @param params.dragModeId - Active dragged sermon id, or null.
 * @param params.dragModeIdRef - Synchronous mirror of the active drag id.
 * @param params.handleDragKey - Web key interceptor.
 * @param params.moveActive - Moves the dragged sermon one position.
 * @param params.exitDragMode - Leaves drag mode.
 */
export const usePlaylistEditDragEffects = ({
  dragModeId,
  dragModeIdRef,
  exitDragMode,
  handleDragKey,
  moveActive,
}: {
  dragModeId: null | string
  dragModeIdRef: RefObject<null | string>
  exitDragMode: () => void
  handleDragKey: (event: unknown) => boolean
  moveActive: (direction: 'down' | 'up') => void
}) => {
  // Web: capture Escape/Enter/arrows while dragging so the drag owns them
  // before roving, Tab/Back cascades or the focused button's keyboard press.
  useEffect(() => {
    if (Platform.OS !== 'web' || dragModeId === null) return
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return
    const listener = (event: KeyboardEvent) => {
      handleDragKey(event)
    }
    window.addEventListener('keydown', listener, { capture: true })
    return () => {
      window.removeEventListener('keydown', listener, { capture: true })
    }
  }, [dragModeId, handleDragKey])

  // Android hardware Back while dragging exits drag mode first: the listener is
  // registered only in drag mode, so it sits on top of the Back stack (same
  // reverse-order ordering as the player cascade and list layers).
  useEffect(() => {
    if (!isDpadNavigationPlatform() || dragModeId === null) return
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      if (dragModeIdRef.current === null) return false
      exitDragMode()
      return true
    })
    return () => listener.remove()
  }, [dragModeId, dragModeIdRef, exitDragMode])

  // D-pad remote Up/Down reorders the active sermon while dragging; the drag
  // consumes the keys instead of roving the list.
  const handleTVEvent = useCallback(
    (event: TVRemoteEvent) => {
      if (!isDpadNavigationPlatform() || dragModeIdRef.current === null) return
      if (Number(event.eventKeyAction) !== KEY_ACTION_UP) return
      if (UP_EVENTS.has(event.eventType)) moveActive('up')
      else if (DOWN_EVENTS.has(event.eventType)) moveActive('down')
    },
    [dragModeIdRef, moveActive],
  )
  useTVKeyEvents(handleTVEvent)
}
