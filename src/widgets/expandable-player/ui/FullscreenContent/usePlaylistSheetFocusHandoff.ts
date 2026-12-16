import { useEffect, useRef } from 'react'
import { type ViewInstance } from 'react-native'
import { requestNativeFocus } from 'shared/lib/tv'

const FOCUS_HANDOFF_DELAY_MS = 16

/**
 * Restores native focus to the fullscreen playlist toggle when the inline
 * queue sheet closes, after the native unmount lays out. Opening focus moves
 * onto the sheet's list container (requested by the list itself).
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
