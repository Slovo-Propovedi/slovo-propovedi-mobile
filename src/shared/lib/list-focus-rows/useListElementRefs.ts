import { type Ref, useCallback, useRef } from 'react'
import { type ViewInstance } from 'react-native'
import { markListFocusStop } from '../list-navigation/containerMarker'

/**
 * Stable ref callbacks and mounted nodes of one list's flat roving stops.
 * @param onNode - Optional observer called on every node mount/unmount.
 * @returns The per-stop ref factory and the mounted-node map.
 */
export const useListElementRefs = (
  onNode?: (elementIndex: number, node: null | ViewInstance) => void,
) => {
  const nodesRef = useRef(new Map<number, null | ViewInstance>())
  const refCallbacksRef = useRef(new Map<number, (node: null | ViewInstance) => void>())

  // Stable per-element ref: FlatList re-renders cells often, and a fresh
  // callback ref would detach/attach the DOM node on every render.
  const getElementRef = useCallback(
    (elementIndex: number): Ref<ViewInstance> => {
      const cached = refCallbacksRef.current.get(elementIndex)
      if (cached !== undefined) return cached

      const callback = (node: null | ViewInstance) => {
        if (node === null) nodesRef.current.delete(elementIndex)
        else {
          nodesRef.current.set(elementIndex, node)
          markListFocusStop(node)
        }
        onNode?.(elementIndex, node)
      }
      refCallbacksRef.current.set(elementIndex, callback)

      return callback
    },
    [onNode],
  )

  return { getElementRef, nodesRef }
}
