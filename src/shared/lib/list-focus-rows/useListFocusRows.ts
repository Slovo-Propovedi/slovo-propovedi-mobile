import { type Ref, type RefObject, useCallback, useEffect, useMemo, useRef } from 'react'
import { Platform, type ViewInstance } from 'react-native'
import { type ListFocusGate } from '../list-navigation/types'
import { useListFocusNavigation } from '../list-navigation/useListFocusNavigation'
import { isTVPlatform } from '../tv/isTVPlatform'
import { createRovedRowScroller, type ListFocusScrollHandle } from './createRovedRowScroller'
import { useTvListFocusGate } from './tvListFocusGate'

/**
 * Wires the shared list-focus model into one virtualized list: roving tab stops
 * plus the real DOM focus/scroll follow (web), and the opt-in native TV gate.
 * @param props - Roving geometry, the list scroll handle and the scroll owner.
 * @param props.elementCount - Flat roving element count (rows × stops per row).
 * @param props.elementsPerRow - Stops per row: 2 with a ⋯ menu, 1 without.
 * @param props.enableTvGate - Opt in to native TV entry: rows stay unfocusable
 *   until the container is pressed, then native focus roves them.
 * @param props.isScrollSuppressed - Owner defers programmatic scroll.
 * @param props.listRef - Handle used to scroll the roved row into view.
 * @param props.rowIndexOffset - Leading non-row list cells before the first row.
 */
export const useListFocusRows = ({
  elementCount,
  elementsPerRow,
  enableTvGate = false,
  isScrollSuppressed,
  listRef,
  rowIndexOffset = 0,
}: {
  elementCount: number
  elementsPerRow: 1 | 2
  enableTvGate?: boolean
  isScrollSuppressed?: () => boolean
  listRef: RefObject<ListFocusScrollHandle | null>
  rowIndexOffset?: number
}) => {
  const nodesRef = useRef(new Map<number, null | ViewInstance>())
  const refCallbacksRef = useRef(new Map<number, (node: null | ViewInstance) => void>())
  const scroller = useMemo(() => createRovedRowScroller(listRef), [listRef])
  const isTvGated = enableTvGate && isTVPlatform()

  useEffect(() => () => scroller.dispose(), [scroller])

  // Stable per-element ref: FlatList re-renders cells often, and a fresh
  // callback ref would detach/attach the DOM node on every render.
  const getElementRef = useCallback((elementIndex: number): Ref<ViewInstance> => {
    const cached = refCallbacksRef.current.get(elementIndex)
    if (cached !== undefined) return cached

    const callback = (node: null | ViewInstance) => {
      if (node === null) nodesRef.current.delete(elementIndex)
      else nodesRef.current.set(elementIndex, node)
    }
    refCallbacksRef.current.set(elementIndex, callback)

    return callback
  }, [])

  const handleFocusedIndexChange = useCallback(
    (elementIndex: number) => {
      // `-1` is the resting state: there is nothing to focus or scroll to.
      if (elementIndex < 0) return

      const node = nodesRef.current.get(elementIndex)
      if (node != null && 'focus' in node && typeof node.focus === 'function') node.focus()

      // A drag or fling owns the offset right now: never fight it. The roved
      // row still took focus, and the browser keeps it in view.
      if (isScrollSuppressed?.()) return

      scroller.scrollToRow(Math.floor(elementIndex / elementsPerRow) + rowIndexOffset)
    },
    [elementsPerRow, isScrollSuppressed, rowIndexOffset, scroller],
  )

  const { containerProps, getElementBindings, model } = useListFocusNavigation({
    elementCount,
    onFocusedIndexChange: handleFocusedIndexChange,
  })
  const { getRowFocus: getTvRowFocus, pressTarget: tvPressTarget } = useTvListFocusGate(
    model,
    elementsPerRow,
  )

  const getWebRowFocus = useCallback(
    (rowIndex: number): ListFocusGate => {
      const rowElementIndex = rowIndex * elementsPerRow
      const rowBindings = getElementBindings(rowElementIndex)
      const gate: ListFocusGate = {
        highlighted: rowBindings.highlighted,
        onFocus: rowBindings.onFocus,
        rowRef: getElementRef(rowElementIndex),
        tabIndex: rowBindings.tabIndex,
      }

      if (elementsPerRow === 2) {
        const menuElementIndex = rowElementIndex + 1
        gate.menuRef = getElementRef(menuElementIndex)
        gate.menuTabIndex = getElementBindings(menuElementIndex).tabIndex
      }

      return gate
    },
    [elementsPerRow, getElementBindings, getElementRef],
  )

  const getRowFocus = useCallback(
    (rowIndex: number): ListFocusGate | undefined => {
      if (isTvGated) return getTvRowFocus(rowIndex)
      // Phones keep their platform default: no gate object at all.
      if (Platform.OS !== 'web') return undefined

      return getWebRowFocus(rowIndex)
    },
    [getTvRowFocus, getWebRowFocus, isTvGated],
  )

  const containerBindings = {
    ...containerProps,
    pressTarget: isTvGated ? tvPressTarget : undefined,
  }

  return {
    containerProps: containerBindings,
    getRowFocus,
    handleScrollToIndexFailed: scroller.handleScrollToIndexFailed,
    isFocusGated: Platform.OS === 'web' || isTvGated,
    listFocusModel: model,
  }
}
