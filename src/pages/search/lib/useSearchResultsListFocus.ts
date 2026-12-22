import { useIsFocused } from 'expo-router'
import { useCallback, useRef } from 'react'
import {
  type ListFocusScrollHandle,
  useListFocusRows,
  useListScrollEnabled,
} from 'shared/lib/list-focus-rows'
import { useDpadListFocusBack, useExitListOnBlur } from 'shared/lib/list-navigation'
import { useListFocusViewportMeasurement } from 'shared/ui'

/**
 * Focus wiring of the search results list: roving stops for the active group,
 * the D-pad list gate (entry target, row trap, Back exit), the measured
 * viewport for the container ring/chip and the scroll handle the rove follows.
 * @param params - Active group geometry.
 * @param params.elementCount - Flat roving element count of the active group.
 * @param params.elementsPerRow - Stops per row: 3 for sermon rows (row, ⋯, heart), 1 otherwise.
 */
export const useSearchResultsListFocus = ({
  elementCount,
  elementsPerRow,
}: {
  elementCount: number
  elementsPerRow: 1 | 3
}) => {
  const listRef = useRef<ListFocusScrollHandle | null>(null)
  const setListRef = useCallback((node: ListFocusScrollHandle | null) => {
    listRef.current = node
  }, [])
  const { containerProps, getRowFocus, handleScrollToIndexFailed, listFocusModel } =
    useListFocusRows({
      elementCount,
      elementsPerRow,
      enableDpadGate: true,
      enableHeaderFocusEscape: true,
      listRef,
    })
  const isFocused = useIsFocused()
  useDpadListFocusBack(listFocusModel)
  useExitListOnBlur(listFocusModel, isFocused)
  const listScrollEnabled = useListScrollEnabled(listFocusModel)
  const { onLayout: handleListLayout, viewport: listViewport } = useListFocusViewportMeasurement()

  return {
    containerProps,
    getRowFocus,
    handleListLayout,
    handleScrollToIndexFailed,
    listFocusModel,
    listScrollEnabled,
    listViewport,
    setListRef,
  }
}
