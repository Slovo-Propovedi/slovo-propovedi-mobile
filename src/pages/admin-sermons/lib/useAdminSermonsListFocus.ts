import { useRef } from 'react'
import { type FlatList } from 'react-native'
import { type APITypes } from 'shared/api'
import { useListFocusRows } from 'shared/lib/list-focus-rows'

/**
 * Web roving-list wiring of the admin sermons list: one stop per row, Tab skips
 * the list and arrows follow the admin page chain.
 * @param sermonCount - Number of sermons currently rendered.
 * @returns List-focus props, row gate factory and the list scroll ref.
 */
export const useAdminSermonsListFocus = (sermonCount: number) => {
  const listRef = useRef<FlatList<APITypes.SermonEntity>>(null)
  const { containerProps, getRowFocus, handleScrollToIndexFailed } = useListFocusRows({
    elementCount: sermonCount,
    elementsPerRow: 1,
    enableHeaderFocusEscape: true,
    listRef,
  })

  return { containerProps, getRowFocus, handleScrollToIndexFailed, listRef }
}
