import { type RefObject, useCallback, useEffect, useMemo } from 'react'
import { Platform } from 'react-native'
import { useIsKeyboardFocus } from '../focus-visibility/useIsKeyboardFocus'
import { useListFocusNavigation } from '../list-navigation/useListFocusNavigation'
import { isDpadNavigationPlatform } from '../tv/isDpadNavigationPlatform'
import { createRovedRowScroller, type ListFocusScrollHandle } from './createRovedRowScroller'
import { useDpadListFocusGate } from './dpadListFocusGate'
import { createRowFocusLayout } from './rowFocusLayout'
import { useListElementRefs } from './useListElementRefs'
import { useListFocusReturn } from './useListFocusReturn'
import { useNativeFocusTags } from './useNativeFocusTags'
import { useRowFocusGate } from './useRowFocusGate'

/**
 * Wires the shared list-focus model into one virtualized list: roving tab stops
 * and DOM focus/scroll follow (web), plus the opt-in Android D-pad gate.
 * @param props - Roving geometry, the list handle and the scroll owner.
 * @param props.elementCount - Flat roving element count (rows × stops per row).
 * @param props.elementsPerRow - Stops per row: the row itself plus its members.
 * @param props.enableDpadGate - Opt in to D-pad entry (rows unfocusable until pressed).
 * @param props.enableHeaderFocusEscape - Legacy page-chain option; web arrows now wrap inside the list.
 * @param props.enableSheetChain - Opt in to the fullscreen sheet chrome/controls chain.
 * @param props.isScreenFocused - Whether the owning screen is the active route (return focus).
 * @param props.isScrollSuppressed - Owner defers programmatic scroll.
 * @param props.listRef - Handle used to scroll the roved row into view.
 * @param props.onContainerFocus - Called when the unentered wrapper gains focus.
 * @param props.rememberEntry - Web: leave the last focused stop as the entry tab stop.
 * @param props.restoreFocusOnReturn - Web: focus the remembered row when the route regains focus.
 * @param props.rowIndexOffset - Leading non-row list cells before the first row.
 * @param props.rowStops - Explicit per-row stop counts for heterogeneous ribbons.
 * @param props.tabThrough - Web: each row is its own Tab stop while arrows still rove.
 */
export const useListFocusRows = ({
  elementCount,
  elementsPerRow,
  enableDpadGate = false,
  enableHeaderFocusEscape = false,
  enableSheetChain = false,
  isScreenFocused = true,
  isScrollSuppressed,
  listRef,
  onContainerFocus,
  rememberEntry = false,
  restoreFocusOnReturn = false,
  rowIndexOffset = 0,
  rowStops,
  tabThrough = false,
}: {
  elementCount: number
  elementsPerRow: number
  enableDpadGate?: boolean
  enableHeaderFocusEscape?: boolean
  enableSheetChain?: boolean
  isScreenFocused?: boolean
  isScrollSuppressed?: () => boolean
  listRef: RefObject<ListFocusScrollHandle | null>
  onContainerFocus?: () => void
  rememberEntry?: boolean
  restoreFocusOnReturn?: boolean
  rowIndexOffset?: number
  rowStops?: readonly number[]
  tabThrough?: boolean
}) => {
  const scroller = useMemo(() => createRovedRowScroller(listRef), [listRef])
  const rowLayout = useMemo(
    () => createRowFocusLayout({ elementsPerRow, rowStops }),
    [elementsPerRow, rowStops],
  )
  const isDpadGated = enableDpadGate && isDpadNavigationPlatform()
  const { tags: nativeTags, trackNode } = useNativeFocusTags(isDpadGated)
  const { getElementRef, nodesRef } = useListElementRefs(trackNode)
  const isKeyboardFocus = useIsKeyboardFocus()

  useEffect(() => () => scroller.dispose(), [scroller])

  const handleFocusedIndexChange = useCallback(
    (elementIndex: number) => {
      // Only keyboard/D-pad roving moves the list; a pointer click just re-anchors the rove.
      if (elementIndex < 0 || !isKeyboardFocus) return

      const node = nodesRef.current.get(elementIndex)
      if (node != null && 'focus' in node && typeof node.focus === 'function') node.focus()

      // A drag or fling owns the offset right now: never fight it. The roved
      // row still took focus, and the browser keeps it in view.
      if (isScrollSuppressed?.()) return

      scroller.scrollToRow(rowLayout.getRowIndex(elementIndex) + rowIndexOffset)
    },
    [isKeyboardFocus, isScrollSuppressed, nodesRef, rowIndexOffset, rowLayout, scroller],
  )

  const { containerProps, getElementBindings, model } = useListFocusNavigation({
    elementCount,
    enableSheetChain,
    nodesRef,
    onFocusedIndexChange: handleFocusedIndexChange,
    rememberEntry,
    tabThrough,
  })
  useListFocusReturn({ isScreenFocused, model, nodesRef, restoreFocusOnReturn })
  const { getRowFocus: getDpadRowFocus, keyTarget: dpadKeyTarget } = useDpadListFocusGate(
    model,
    rowLayout,
    enableHeaderFocusEscape,
    getElementRef,
    nativeTags,
    onContainerFocus,
    enableSheetChain,
  )

  const getRowFocus = useRowFocusGate({
    getDpadRowFocus,
    getElementBindings,
    getElementRef,
    isDpadGated,
    rowLayout,
  })

  return {
    containerProps: {
      ...containerProps,
      keyTarget: isDpadGated ? dpadKeyTarget : undefined,
    },
    getRowFocus,
    handleScrollToIndexFailed: scroller.handleScrollToIndexFailed,
    isFocusGated: Platform.OS === 'web' || isDpadGated,
    listFocusModel: model,
  }
}
