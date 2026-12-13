import { type Ref, type RefObject, useCallback, useEffect, useMemo, useRef } from 'react'
import { Platform, type ViewInstance } from 'react-native'
import { type ListFocusGate } from '../list-navigation/types'
import { useListFocusNavigation } from '../list-navigation/useListFocusNavigation'
import { isDpadNavigationPlatform } from '../tv/isDpadNavigationPlatform'
import { createRovedRowScroller, type ListFocusScrollHandle } from './createRovedRowScroller'
import { useDpadListFocusGate } from './dpadListFocusGate'

/**
 * Wires the shared list-focus model into one virtualized list: roving tab stops
 * plus the real DOM focus/scroll follow (web), and the opt-in Android D-pad
 * gate that also covers phones and tablets with a hardware keyboard.
 * @param props - Roving geometry, the list scroll handle and the scroll owner.
 * @param props.elementCount - Flat roving element count (rows × stops per row).
 * @param props.elementsPerRow - Stops per row: 2 with a ⋯ menu, 1 without.
 * @param props.enableDpadGate - Opt in to native D-pad entry: rows stay
 *   unfocusable until the container is pressed, then native focus roves them.
 * @param props.isScrollSuppressed - Owner defers programmatic scroll.
 * @param props.listRef - Handle used to scroll the roved row into view.
 * @param props.rowIndexOffset - Leading non-row list cells before the first row.
 */
export const useListFocusRows = ({
  elementCount,
  elementsPerRow,
  enableDpadGate = false,
  isScrollSuppressed,
  listRef,
  rowIndexOffset = 0,
}: {
  elementCount: number
  elementsPerRow: 1 | 2
  enableDpadGate?: boolean
  isScrollSuppressed?: () => boolean
  listRef: RefObject<ListFocusScrollHandle | null>
  rowIndexOffset?: number
}) => {
  const nodesRef = useRef(new Map<number, null | ViewInstance>())
  const refCallbacksRef = useRef(new Map<number, (node: null | ViewInstance) => void>())
  const scroller = useMemo(() => createRovedRowScroller(listRef), [listRef])
  const isDpadGated = enableDpadGate && isDpadNavigationPlatform()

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
  const { getRowFocus: getDpadRowFocus, pressTarget: dpadPressTarget } = useDpadListFocusGate(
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
        gate.menuOnFocus = getElementBindings(rowElementIndex + 1).onFocus
        gate.menuRef = getElementRef(rowElementIndex + 1)
        gate.menuTabIndex = getElementBindings(rowElementIndex + 1).tabIndex
      }

      return gate
    },
    [elementsPerRow, getElementBindings, getElementRef],
  )

  const getRowFocus = useCallback(
    (rowIndex: number): ListFocusGate | undefined => {
      if (isDpadGated) return getDpadRowFocus(rowIndex)
      // iOS keeps its platform default: no gate object at all.
      if (Platform.OS !== 'web') return undefined

      return getWebRowFocus(rowIndex)
    },
    [getDpadRowFocus, getWebRowFocus, isDpadGated],
  )

  const containerBindings = {
    ...containerProps,
    pressTarget: isDpadGated ? dpadPressTarget : undefined,
  }

  return {
    containerProps: containerBindings,
    getRowFocus,
    handleScrollToIndexFailed: scroller.handleScrollToIndexFailed,
    isFocusGated: Platform.OS === 'web' || isDpadGated,
    listFocusModel: model,
  }
}
