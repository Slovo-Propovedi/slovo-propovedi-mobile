import { useRef } from 'react'
import { type FlatList } from 'react-native'
import { type APITypes } from 'shared/api'
import { useListFocusRows } from 'shared/lib/list-focus-rows'

/**
 * Web roving-list wiring of the flag-detail user list: one toggle stop per row,
 * Tab skips the list and arrows follow the admin page chain.
 * @param userCount - Number of user rows currently rendered.
 * @returns List-focus props, row gate factory and the list scroll ref.
 */
export const useFlagOverridesListFocus = (userCount: number) => {
  const listRef = useRef<FlatList<APITypes.UserResponse>>(null)
  const { containerProps, getRowFocus, handleScrollToIndexFailed } = useListFocusRows({
    elementCount: userCount,
    elementsPerRow: 1,
    enableHeaderFocusEscape: true,
    listRef,
  })

  return { containerProps, getRowFocus, handleScrollToIndexFailed, listRef }
}
