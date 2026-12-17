import { useRef } from 'react'
import { type ListFocusScrollHandle, useListFocusRows } from 'shared/lib/list-focus-rows'

/**
 * Web roving-list wiring of the «Ещё» menu items: one stop per item, Tab skips
 * the list and arrows escape through the page header/mini-pill chain.
 * @param itemCount - Number of menu items in the list.
 * @returns List-focus props and row gate factory.
 */
export const useMoreMenuFocus = (itemCount: number) => {
  const listRef = useRef<ListFocusScrollHandle | null>(null)
  const { containerProps, getRowFocus } = useListFocusRows({
    elementCount: itemCount,
    elementsPerRow: 1,
    enableHeaderFocusEscape: true,
    listRef,
  })

  return { containerProps, getRowFocus }
}
