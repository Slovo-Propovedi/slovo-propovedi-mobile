import { useRef } from 'react'
import { type ListFocusScrollHandle, useListFocusRows } from 'shared/lib/list-focus-rows'

// Every drag row has three roving stops: row, drag handle and delete action.
const STOPS_PER_ROW = 3

/**
 * Web roving-list wiring of the playlist drag list: row, drag handle and
 * delete action form one flat rove; Tab skips the whole list.
 * @param itemCount - Number of playlists in the list.
 * @returns List-focus props and row gate factory.
 */
export const useMyPlaylistsDragFocus = (itemCount: number) => {
  const listRef = useRef<ListFocusScrollHandle | null>(null)
  const { containerProps, getRowFocus } = useListFocusRows({
    elementCount: itemCount * STOPS_PER_ROW,
    elementsPerRow: STOPS_PER_ROW,
    enableHeaderFocusEscape: true,
    listRef,
  })

  return { containerProps, getRowFocus }
}
