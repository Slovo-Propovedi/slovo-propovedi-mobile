import { type Ref, type RefObject, useCallback, useEffect, useMemo, useRef } from 'react'
import { Platform, type ViewInstance } from 'react-native'
import { type ListFocusGate } from '../list-navigation/types'
import { useListFocusNavigation } from '../list-navigation/useListFocusNavigation'
import { createRovedRowScroller, type ListFocusScrollHandle } from './createRovedRowScroller'

const isFocusableNode = (node: unknown): node is { focus: () => void } =>
  typeof node === 'object' && node !== null && 'focus' in node && typeof node.focus === 'function'

/**
 * Wires the shared list-focus model into one virtualized list: roving tab stops
 * plus the real DOM focus/scroll follow (web only, inert on native).
 * @param props - Roving geometry, the list scroll handle and the scroll owner.
 * @param props.elementCount - Flat roving element count (rows × stops per row).
 * @param props.elementsPerRow - Stops per row: 2 with a ⋯ menu, 1 without.
 * @param props.isScrollSuppressed - Owner defers programmatic scroll (a drag or
 * fling is in control); the DOM focus follow still runs.
 * @param props.listRef - Handle used to scroll the roved row into view.
 * @param props.rowIndexOffset - Leading non-row list cells before the first row.
 * @returns The container props, per-row gate factory and scroll retry.
 */
export const useListFocusRows = ({
  elementCount,
  elementsPerRow,
  isScrollSuppressed,
  listRef,
  rowIndexOffset = 0,
}: {
  elementCount: number
  elementsPerRow: 1 | 2
  isScrollSuppressed?: () => boolean
  listRef: RefObject<ListFocusScrollHandle | null>
  rowIndexOffset?: number
}) => {
  const nodesRef = useRef(new Map<number, null | ViewInstance>())
  const refCallbacksRef = useRef(new Map<number, (node: null | ViewInstance) => void>())
  const scroller = useMemo(() => createRovedRowScroller(listRef), [listRef])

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
      if (isFocusableNode(node)) node.focus()

      // A drag or fling owns the offset right now: never fight it. The roved
      // row still took focus, and the browser keeps it in view.
      if (isScrollSuppressed?.()) return

      scroller.scrollToRow(Math.floor(elementIndex / elementsPerRow) + rowIndexOffset)
    },
    [elementsPerRow, isScrollSuppressed, rowIndexOffset, scroller],
  )

  const { containerProps, getElementBindings } = useListFocusNavigation({
    elementCount,
    onFocusedIndexChange: handleFocusedIndexChange,
  })

  const getRowFocus = useCallback(
    (rowIndex: number): ListFocusGate | undefined => {
      if (Platform.OS !== 'web') return undefined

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

  const { handleScrollToIndexFailed } = scroller

  return { containerProps, getRowFocus, handleScrollToIndexFailed }
}
