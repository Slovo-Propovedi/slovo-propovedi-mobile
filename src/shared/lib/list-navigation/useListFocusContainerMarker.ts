import { useCallback, useEffect, useRef } from 'react'
import { Platform } from 'react-native'
import { markListFocusContainer, markListFocusEntered } from './containerMarker'

/**
 * DOM markers of one list-focus container: the container tag used by the player
 * shortcut guard, plus the entered flag that tells the page Tab cycle whether
 * the list handler currently owns Tab. The markers follow the model's entered
 * state independently of focus events.
 * @param isEntered - Whether the list currently owns keyboard focus.
 * @returns Node ref and callback ref to attach to the container.
 */
export const useListFocusContainerMarker = (isEntered: boolean) => {
  const isEnteredRef = useRef(isEntered)
  const containerNodeRef = useRef<unknown>(null)

  useEffect(() => {
    isEnteredRef.current = isEntered
    if (Platform.OS === 'web') markListFocusEntered(containerNodeRef.current, isEntered)
  }, [isEntered])

  const containerRef = useCallback((node: unknown) => {
    containerNodeRef.current = node
    if (Platform.OS !== 'web') return
    markListFocusContainer(node)
    markListFocusEntered(node, isEnteredRef.current)
  }, [])

  return { containerNodeRef, containerRef }
}
