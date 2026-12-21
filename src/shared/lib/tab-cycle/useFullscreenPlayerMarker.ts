import { useCallback, useEffect, useRef } from 'react'
import { Platform } from 'react-native'
import { markFullscreenPlayer } from './webTabCycle.markers'

/**
 * DOM marker of the expanded fullscreen player: the page Tab cycle scopes its
 * stop plan to the player surface while the attribute is present and drops the
 * marker when the player collapses, so the covered page rejoins the cycle.
 * @param isExpanded - Whether the player currently owns the screen.
 * @returns Callback ref to attach to the fullscreen player surface.
 */
export const useFullscreenPlayerMarker = (isExpanded: boolean) => {
  const nodeRef = useRef<unknown>(null)
  const markerRef = useCallback((node: unknown) => {
    nodeRef.current = node
  }, [])

  useEffect(() => {
    if (Platform.OS !== 'web') return
    const node = nodeRef.current
    if (node === null) return
    markFullscreenPlayer(node, isExpanded)

    return () => markFullscreenPlayer(node, false)
  }, [isExpanded])

  return markerRef
}
