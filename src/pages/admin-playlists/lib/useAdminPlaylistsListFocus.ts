import { useRef } from 'react'
import { type FlatList } from 'react-native'
import { useListFocusRows } from 'shared/lib/list-focus-rows'
import { type AdminPlaylistsListItem } from './playlistListItem'

/**
 * Web roving-list wiring of the admin playlists list: one stop per row, Tab
 * skips the list and arrows follow the admin page chain.
 * @param playlistCount - Number of playlists currently rendered.
 * @returns List-focus props, row gate factory and the list scroll ref.
 */
export const useAdminPlaylistsListFocus = (playlistCount: number) => {
  const listRef = useRef<FlatList<AdminPlaylistsListItem>>(null)
  const { containerProps, getRowFocus, handleScrollToIndexFailed } = useListFocusRows({
    elementCount: playlistCount,
    elementsPerRow: 1,
    enableHeaderFocusEscape: true,
    listRef,
  })

  return { containerProps, getRowFocus, handleScrollToIndexFailed, listRef }
}
