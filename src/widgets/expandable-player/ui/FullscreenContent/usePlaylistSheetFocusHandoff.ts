import { useEffect, useRef } from 'react'
import { type ViewInstance } from 'react-native'
import { requestNativeFocus } from 'shared/lib/tv'

// The close also triggers the list container's own 16 ms focus restore
// (FOCUS_REQUEST_DELAY_MS in ListFocusContainer); the handoff must be strictly
// later so it is the final focus target rather than winning by effect order.
const FOCUS_HANDOFF_DELAY_MS = 32

/**
 * Restores native focus to the fullscreen playlist toggle when the inline
 * queue closes. Opening requests focus on the sheet's list container itself
 * (`requestFocus`); closing also triggers that container's own 16 ms restore,
 * so the handoff waits 32 ms and lands strictly later as the final target.
 * @param params - Handoff state and current toggle node.
 * @param params.isActive - Whether the fullscreen player owns TV focus wiring.
 * @param params.isOpen - Whether the inline queue is open.
 * @param params.toggleNode - Current native node of the playlist toggle.
 */
export const usePlaylistSheetFocusHandoff = ({
  isActive,
  isOpen,
  toggleNode,
}: {
  isActive: boolean
  isOpen: boolean
  toggleNode: null | ViewInstance
}) => {
  const wasOpenRef = useRef(isOpen)

  useEffect(() => {
    const wasOpen = wasOpenRef.current
    wasOpenRef.current = isOpen
    if (!isActive || !wasOpen || isOpen) return

    const timer = setTimeout(() => requestNativeFocus(toggleNode), FOCUS_HANDOFF_DELAY_MS)

    return () => clearTimeout(timer)
  }, [isActive, isOpen, toggleNode])
}
