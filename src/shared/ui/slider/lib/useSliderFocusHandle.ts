import { useCallback, useEffect, useMemo, useRef } from 'react'
import { findSliderTitleNode } from './sliderAdjacentTitle'
import {
  type SliderFocusHandle,
  type SliderFocusHandleRef,
  type SliderItemRef,
  type SliderItemRefGetter,
} from './sliderFocus.types'
import { type GlideToOffset } from './sliderScroll.types'

interface SliderFocusHandleOptions {
  columnCount: number
  focusHandleRef: SliderFocusHandleRef
  glideToOffset: GlideToOffset
  itemCount: number
  rows: number
}

const focusNode = (node: unknown): void => {
  if (typeof node !== 'object' || node === null || !('focus' in node)) return
  if (typeof node.focus === 'function') node.focus.call(node)
}

// Slides register their host element by global index; the keydown handler looks
// the focused element up here and focuses the neighbour the arrows select.
export const useSliderFocusHandle = ({
  columnCount,
  focusHandleRef,
  glideToOffset,
  itemCount,
  rows,
}: SliderFocusHandleOptions): { getItemRef: SliderItemRefGetter } => {
  const nodesRef = useRef(new Map<number, unknown>())
  const itemRefsRef = useRef(new Map<number, SliderItemRef>())

  const getItemRef = useCallback<SliderItemRefGetter>(globalIndex => {
    const existing = itemRefsRef.current.get(globalIndex)
    if (existing) return existing

    const register = (instance: unknown) => {
      if (instance === null) nodesRef.current.delete(globalIndex)
      else nodesRef.current.set(globalIndex, instance)
    }
    itemRefsRef.current.set(globalIndex, register)

    return register
  }, [])

  const handle = useMemo<SliderFocusHandle>(
    () => ({
      columnCount,
      findItemIndex: target => {
        for (const [index, node] of nodesRef.current) if (node === target) return index

        return null
      },
      focusItem: globalIndex => {
        // Focus first: the browser reveals the element, then the glide corrects
        // the offset to the column's snap point through the shared scroll path.
        focusNode(nodesRef.current.get(globalIndex))
        glideToOffset(Math.floor(globalIndex / rows))
      },
      focusTitle: from => {
        const title = findSliderTitleNode(from, 'self')
        if (title === null) return false
        focusNode(title)

        return true
      },
      getAdjacentTitle: (from, direction) => findSliderTitleNode(from, direction),
      itemCount,
      rows,
    }),
    [columnCount, glideToOffset, itemCount, rows],
  )

  useEffect(() => {
    focusHandleRef.current = handle

    return () => {
      focusHandleRef.current = null
    }
  }, [focusHandleRef, handle])

  return { getItemRef }
}
