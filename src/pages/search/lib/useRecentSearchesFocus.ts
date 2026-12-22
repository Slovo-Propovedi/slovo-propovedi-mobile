import { useRef } from 'react'
import { type ListFocusScrollHandle, useListFocusRows } from 'shared/lib/list-focus-rows'

// Every stored-search row has three roving stops: the row, its heart and its ⋯ menu.
const STOPS_PER_ROW = 3

/**
 * Web roving-list wiring of the «Недавние поиски» list: rows rove through
 * row ↔ ⋯, Tab skips the list and arrows follow the search page chain.
 * @param entryCount - Number of stored search entries in the list.
 * @returns List-focus props and row gate factory.
 */
export const useRecentSearchesFocus = (entryCount: number) => {
  const listRef = useRef<ListFocusScrollHandle | null>(null)
  const { containerProps, getRowFocus } = useListFocusRows({
    elementCount: entryCount * STOPS_PER_ROW,
    elementsPerRow: STOPS_PER_ROW,
    enableHeaderFocusEscape: true,
    listRef,
  })

  return { containerProps, getRowFocus }
}
