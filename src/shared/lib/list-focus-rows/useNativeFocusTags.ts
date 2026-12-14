import { useCallback, useState } from 'react'
import { findNodeHandle, type ViewInstance } from 'react-native'

/**
 * React tags of mounted flat roving stops on native D-pad lists. Refs report
 * every mount/unmount; changes re-render gates so explicit nextFocus routes
 * follow the mounted stops (virtualized rows come and go).
 * @param enabled - Whether the list has a native D-pad focus gate.
 * @returns Current tag map and the ref-report callback.
 */
export const useNativeFocusTags = (enabled: boolean) => {
  const [tags, setTags] = useState<ReadonlyMap<number, number>>(() => new Map())
  const trackNode = useCallback(
    (elementIndex: number, node: null | ViewInstance) => {
      if (!enabled) return
      const tag = node === null ? null : findNodeHandle(node)
      setTags(previous => {
        const previousTag = previous.get(elementIndex)
        if (typeof tag !== 'number') {
          if (previousTag === undefined) return previous
          const next = new Map(previous)
          next.delete(elementIndex)
          return next
        }
        if (previousTag === tag) return previous
        const next = new Map(previous)
        next.set(elementIndex, tag)
        return next
      })
    },
    [enabled],
  )

  return { tags, trackNode }
}
