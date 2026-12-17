import { useRef } from 'react'
import { type ListFocusScrollHandle, useListFocusRows } from 'shared/lib/list-focus-rows'

/**
 * Web roving-list wiring of the sermon-detail playlist rows: one stop per row,
 * Tab skips the list and arrows follow the admin page chain.
 * @param playlistCount - Number of playlist rows currently rendered.
 * @returns List-focus props and row gate factory.
 */
export const useSermonPlaylistsFocus = (playlistCount: number) => {
  const listRef = useRef<ListFocusScrollHandle | null>(null)
  const { containerProps, getRowFocus } = useListFocusRows({
    elementCount: playlistCount,
    elementsPerRow: 1,
    enableHeaderFocusEscape: true,
    listRef,
  })

  return { containerProps, getRowFocus }
}
