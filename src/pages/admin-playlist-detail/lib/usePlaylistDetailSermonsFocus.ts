import { useRef } from 'react'
import { type ListFocusScrollHandle, useListFocusRows } from 'shared/lib/list-focus-rows'

// Every sermon row has two roving stops: the row itself and its drag handle.
const STOPS_PER_ROW = 2

/**
 * Web roving-list wiring of the playlist-detail sermons list: row ↔ drag
 * handle, Tab skips the list and arrows follow the admin page chain.
 * @param sermonCount - Number of sermon rows currently rendered.
 * @returns List-focus props and row gate factory.
 */
export const usePlaylistDetailSermonsFocus = (sermonCount: number) => {
  const listRef = useRef<ListFocusScrollHandle | null>(null)
  const { containerProps, getRowFocus } = useListFocusRows({
    elementCount: sermonCount * STOPS_PER_ROW,
    elementsPerRow: STOPS_PER_ROW,
    enableHeaderFocusEscape: true,
    listRef,
  })

  return { containerProps, getRowFocus }
}
