import { useIsFocused } from 'expo-router'
import { useCallback, useMemo, useRef } from 'react'
import { type LayoutChangeEvent } from 'react-native'
import {
  type ListFocusScrollHandle,
  type ScrollToIndexFailure,
  useListFocusRows,
  useListScrollEnabled,
} from 'shared/lib/list-focus-rows'
import {
  type ListFocusGate,
  useDpadListFocusBack,
  useExitListOnBlur,
} from 'shared/lib/list-navigation'
import { useThemedScrollThumbColor, useThemedScrollThumbRef } from 'shared/lib/scrollbar-tint'
import { useListFocusViewportMeasurement } from 'shared/ui'

export interface SearchResultsFocus {
  getRowFocus: (resultRowIndex: number) => ListFocusGate | undefined
  handleListLayout: (event: LayoutChangeEvent) => void
  handleScrollToIndexFailed: (failure: ScrollToIndexFailure) => void
  listScrollEnabled: boolean
  setListRef: (node: ListFocusScrollHandle | null) => void
}

/**
 * Focus wiring of the search list: one roving ribbon over the visible
 * suggestion rows followed by the result rows of the active group. The same
 * model spans the typing and submitted poses (suggestions prepend stops while
 * visible, disappear on submit, results keep their stops), so the D-pad gate
 * and the web rove continue through the pose switch.
 * @param options - Ribbon geometry.
 * @param options.suggestionCount - Visible suggestion rows (leading 1-stop rows).
 * @param options.resultRowCount - Result rows of the active group.
 * @param options.resultStopsPerRow - Stops per result row: 3 for sermon rows, 1 otherwise.
 */
export const useSearchListFocus = ({
  resultRowCount,
  resultStopsPerRow,
  suggestionCount,
}: {
  resultRowCount: number
  resultStopsPerRow: 1 | 3
  suggestionCount: number
}) => {
  const resultsRef = useRef<ListFocusScrollHandle | null>(null)
  const trackListRef = useCallback((node: ListFocusScrollHandle | null) => {
    resultsRef.current = node
  }, [])
  const setListRef = useThemedScrollThumbRef(trackListRef)
  useThemedScrollThumbColor(resultsRef)
  const rowStops = useMemo(
    () => [
      ...Array.from({ length: suggestionCount }, () => 1),
      ...Array.from({ length: resultRowCount }, () => resultStopsPerRow),
    ],
    [resultRowCount, resultStopsPerRow, suggestionCount],
  )
  // The rove scrolls the result FlatList by its data index; suggestion rows
  // resolve to a negative offset and stay out of the list's scroll.
  const scrollRef = useMemo<{ current: ListFocusScrollHandle }>(
    () => ({
      current: {
        scrollToIndex: params => resultsRef.current?.scrollToIndex(params),
        scrollToOffset: params => resultsRef.current?.scrollToOffset(params),
      },
    }),
    [],
  )
  const { containerProps, getRowFocus, handleScrollToIndexFailed, listFocusModel } =
    useListFocusRows({
      elementCount: rowStops.reduce((total, stops) => total + stops, 0),
      elementsPerRow: 1,
      enableDpadGate: true,
      enableHeaderFocusEscape: true,
      listRef: scrollRef,
      rowIndexOffset: -suggestionCount,
      rowStops,
    })
  const isFocused = useIsFocused()
  useDpadListFocusBack(listFocusModel)
  useExitListOnBlur(listFocusModel, isFocused)
  const listScrollEnabled = useListScrollEnabled(listFocusModel)
  const { onLayout: handleListLayout, viewport: listViewport } = useListFocusViewportMeasurement()
  const getResultRowFocus = useCallback(
    (rowIndex: number) =>
      rowIndex < resultRowCount ? getRowFocus(suggestionCount + rowIndex) : undefined,
    [getRowFocus, resultRowCount, suggestionCount],
  )
  const resultFocus = useMemo<SearchResultsFocus>(
    () => ({
      getRowFocus: getResultRowFocus,
      handleListLayout,
      handleScrollToIndexFailed,
      listScrollEnabled,
      setListRef,
    }),
    [getResultRowFocus, handleListLayout, handleScrollToIndexFailed, listScrollEnabled, setListRef],
  )

  return {
    containerProps,
    getRowFocus,
    listFocusModel,
    listViewport,
    resultFocus,
  }
}
