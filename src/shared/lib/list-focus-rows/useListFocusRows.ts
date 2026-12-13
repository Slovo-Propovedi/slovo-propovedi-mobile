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
 * @param props - Roving geometry and the list scroll handle.
 * @param props.elementCount - Flat roving element count (rows × stops per row).
 * @param props.elementsPerRow - Stops per row: 2 with a ⋯ menu, 1 without.
 * @param props.listRef - Handle used to scroll the roved row into view.
 * @returns The container key handler, per-row gate factory and scroll retry.
 */
export const useListFocusRows = ({
  elementCount,
  elementsPerRow,
  listRef,
}: {
  elementCount: number
  elementsPerRow: 1 | 2
  listRef: RefObject<ListFocusScrollHandle | null>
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

      scroller.scrollToRow(Math.floor(elementIndex / elementsPerRow))
    },
    [elementsPerRow, scroller],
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
