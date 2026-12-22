import { type RefObject, useCallback, useEffect, useMemo } from 'react'
import { Platform } from 'react-native'
import { type ListFocusGate } from '../list-navigation/types'
import { useListFocusNavigation } from '../list-navigation/useListFocusNavigation'
import { isDpadNavigationPlatform } from '../tv/isDpadNavigationPlatform'
import { buildWebRowFocus } from './buildWebRowFocus'
import { createRovedRowScroller, type ListFocusScrollHandle } from './createRovedRowScroller'
import { useDpadListFocusGate } from './dpadListFocusGate'
import { useListElementRefs } from './useListElementRefs'
import { useListFocusReturn } from './useListFocusReturn'
import { useNativeFocusTags } from './useNativeFocusTags'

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
  tabThrough?: boolean
}) => {
  const scroller = useMemo(() => createRovedRowScroller(listRef), [listRef])
  const isDpadGated = enableDpadGate && isDpadNavigationPlatform()
  const { tags: nativeTags, trackNode } = useNativeFocusTags(isDpadGated)
  const { getElementRef, nodesRef } = useListElementRefs(trackNode)

  useEffect(() => () => scroller.dispose(), [scroller])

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
    [elementsPerRow, isScrollSuppressed, nodesRef, rowIndexOffset, scroller],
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
    elementsPerRow,
    enableHeaderFocusEscape,
    getElementRef,
    nativeTags,
    onContainerFocus,
    enableSheetChain,
  )

  const getWebRowFocus = useCallback(
    (rowIndex: number): ListFocusGate =>
      buildWebRowFocus({ elementsPerRow, getElementBindings, getElementRef, rowIndex }),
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
