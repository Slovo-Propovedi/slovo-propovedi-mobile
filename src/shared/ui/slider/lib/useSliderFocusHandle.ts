import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Platform } from 'react-native'
import { rememberSliderRegionEntry } from '../../../lib/list-navigation/sliderRegionEntry'
import { focusDomNode } from '../../../lib/tab-cycle/webTabCycle.dom'
import { focusPreviousSliderEntry } from './focusSliderPreviousEntry'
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

// Slides register their host element by global index; the keydown handler looks
// the focused element up here and focuses the neighbour the arrows select.
export const useSliderFocusHandle = ({
  columnCount,
  focusHandleRef,
  glideToOffset,
  itemCount,
  rows,
}: SliderFocusHandleOptions): {
  getItemRef: SliderItemRefGetter
  getItemTabIndex: (globalIndex: number) => -1 | 0 | undefined
  rememberItemFocus: (globalIndex: number) => void
} => {
  const nodesRef = useRef(new Map<number, unknown>())
  const itemRefsRef = useRef(new Map<number, SliderItemRef>())
  const rovingIndexRef = useRef(0)
  const [rovingIndex, setRovingIndex] = useState(0)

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

  const rememberItemFocus = useCallback(
    (globalIndex: number) => {
      if (Platform.OS !== 'web') return
      if (globalIndex < 0 || globalIndex >= itemCount) return
      rememberSliderRegionEntry(nodesRef.current.get(globalIndex))
      rovingIndexRef.current = globalIndex
      setRovingIndex(current => (current === globalIndex ? current : globalIndex))
    },
    [itemCount],
  )

  const focusEntry = useCallback(() => {
    const remembered = rovingIndexRef.current
    const preferred = remembered >= 0 && remembered < itemCount ? remembered : 0
    const preferredNode = nodesRef.current.get(preferred)
    const targetIndex = preferredNode === undefined ? 0 : preferred
    const node = preferredNode ?? nodesRef.current.get(0)
    if (node === undefined) return false
    focusDomNode(node)
    rememberItemFocus(targetIndex)
    glideToOffset(Math.floor(targetIndex / rows))

    return true
  }, [glideToOffset, itemCount, rememberItemFocus, rows])

  const handle = useMemo<SliderFocusHandle>(
    () => ({
      columnCount,
      findItemIndex: target => {
        for (const [index, node] of nodesRef.current) if (node === target) return index

        return null
      },
      focusEntry,
      focusItem: globalIndex => {
        // Focus first: the browser reveals the element, then the glide corrects
        // the offset to the column's snap point through the shared scroll path.
        focusDomNode(nodesRef.current.get(globalIndex))
        rememberItemFocus(globalIndex)
        glideToOffset(Math.floor(globalIndex / rows))
      },
      focusPreviousEntry: focusPreviousSliderEntry,
      focusTitle: from => {
        const title = findSliderTitleNode(from, 'self')
        if (title === null) return false

        return focusDomNode(title)
      },
      getAdjacentTitle: (from, direction) => findSliderTitleNode(from, direction),
      itemCount,
      rows,
    }),
    [columnCount, focusEntry, glideToOffset, itemCount, rememberItemFocus, rows],
  )

  useEffect(() => {
    focusHandleRef.current = handle

    return () => {
      focusHandleRef.current = null
    }
  }, [focusHandleRef, handle])

  const getItemTabIndex = useCallback(
    (globalIndex: number): -1 | 0 | undefined => {
      if (Platform.OS !== 'web') return undefined

      return globalIndex === rovingIndex ? 0 : -1
    },
    [rovingIndex],
  )

  return { getItemRef, getItemTabIndex, rememberItemFocus }
}
