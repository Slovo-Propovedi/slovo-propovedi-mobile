import { type Ref, type RefCallback, useCallback } from 'react'

const assignRef = <T>(ref: Ref<T> | undefined, node: null | T) => {
  if (typeof ref === 'function') ref(node)
  else if (ref !== null && ref !== undefined) ref.current = node
}

/**
 * Merges two refs into one stable callback so a list keeps its own handle while
 * still exposing the node to the owner (e.g. Scroll-to-list).
 * @param first - First ref to feed.
 * @param second - Second ref to feed.
 * @returns A callback ref that assigns the node to both refs.
 */
export const useMergedRef = <T>(first: Ref<T>, second: Ref<T>): RefCallback<T> =>
  useCallback(
    (node: null | T) => {
      assignRef(first, node)
      assignRef(second, node)
    },
    [first, second],
  )
