import { useEffect, useRef } from 'react'
import { Platform } from 'react-native'
import { focusDomNode, focusFirstTabbableIn } from 'shared/lib/tab-cycle'

// Mirrors the TV handoff timing so the final focus target lands a tick past
// the list container's own 16 ms restore window.
const FOCUS_HANDOFF_DELAY_MS = 17

interface FocusNodeRef {
  readonly current: unknown
}

/**
 * Web focus handoff of the fullscreen playlist sheet. Once the sheet settles
 * after opening, focus lands on the first tabbable inside the sheet container
 * (the cover-row favorite button, the DOM-first chrome); when the sheet starts
 * closing, focus returns to the playlist toggle. Both moves are web-only and
 * no-op when the target node is absent (sheet failed to mount, toggle gone).
 * @param params - Handoff state and the web-safe container/toggle refs.
 * @param params.isOpen - Whether the inline queue is open.
 * @param params.isSettled - Whether the cover-to-queue morph has settled.
 * @param params.sheetContainerRef - Ref of the sheet list container DOM node.
 * @param params.toggleRef - Ref of the playlist toggle DOM node.
 */
export const usePlaylistSheetWebFocusHandoff = ({
  isOpen,
  isSettled,
  sheetContainerRef,
  toggleRef,
}: {
  isOpen: boolean
  isSettled: boolean
  sheetContainerRef: FocusNodeRef
  toggleRef: FocusNodeRef
}) => {
  const wasOpenRef = useRef(isOpen)
  const awaitingOpenFocusRef = useRef(false)

  useEffect(() => {
    const wasOpen = wasOpenRef.current
    wasOpenRef.current = isOpen
    if (Platform.OS !== 'web') return
    if (!wasOpen && isOpen) {
      awaitingOpenFocusRef.current = true
      return
    }
    if (!wasOpen || isOpen) return

    awaitingOpenFocusRef.current = false
    const timer = setTimeout(() => focusDomNode(toggleRef.current), FOCUS_HANDOFF_DELAY_MS)

    return () => clearTimeout(timer)
  }, [isOpen, toggleRef])

  useEffect(() => {
    if (Platform.OS !== 'web' || !isOpen || !isSettled || !awaitingOpenFocusRef.current) return

    const timer = setTimeout(() => {
      awaitingOpenFocusRef.current = false
      const container = sheetContainerRef.current
      if (container === null) return
      focusFirstTabbableIn(container)
    }, FOCUS_HANDOFF_DELAY_MS)

    return () => clearTimeout(timer)
  }, [isOpen, isSettled, sheetContainerRef])
}
