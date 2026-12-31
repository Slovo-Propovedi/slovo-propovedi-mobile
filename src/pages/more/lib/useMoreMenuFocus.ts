import { useIsFocused } from 'expo-router'
import { useRef } from 'react'
import { type ListFocusScrollHandle, useListFocusRows } from 'shared/lib/list-focus-rows'
import { useDpadListFocusBack } from 'shared/lib/list-navigation'

/**
 * Web roving-list wiring of the «Ещё» menu items: arrows rove the items and
 * wrap at the ends, while every item stays its own native Tab stop (the page
 * cycle walks them one by one). Returning from a sub-screen focuses the item
 * the user left from.
 * @param itemCount - Number of menu items in the list.
 * @returns List-focus props and row gate factory.
 */
export const useMoreMenuFocus = (itemCount: number) => {
  const listRef = useRef<ListFocusScrollHandle | null>(null)
  const isScreenFocused = useIsFocused()
  const { containerProps, getRowFocus, listFocusModel } = useListFocusRows({
    elementCount: itemCount,
    elementsPerRow: 1,
    enableDpadGate: true,
    enableHeaderFocusEscape: true,
    isScreenFocused,
    listRef,
    restoreFocusOnReturn: true,
    tabThrough: true,
  })
  useDpadListFocusBack(listFocusModel)

  return { containerProps, getRowFocus, listFocusModel }
}
