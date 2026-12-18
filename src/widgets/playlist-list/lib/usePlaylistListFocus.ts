import { useIsFocused } from 'expo-router'
import { type RefObject } from 'react'
import { type FlatList } from 'react-native'
import { useListFocusRows, useListScrollEnabled } from 'shared/lib/list-focus-rows'
import { useDpadListFocusBack, useExitListOnBlur } from 'shared/lib/list-navigation'
import { type PlaylistListItemData } from '../model'

/**
 * Roving list-focus wiring of the playlist list: one stop per row on web/D-pad,
 * Back exit, screen-focus exit and TV scroll gating.
 * @param params - List length and FlatList handle.
 * @param params.elementCount - Number of playlist rows.
 * @param params.listRef - FlatList ref used for scroll-into-view.
 * @returns Container props, row gate factory, scroll failure handler and scroll switch.
 */
export const usePlaylistListFocus = ({
  elementCount,
  listRef,
}: {
  elementCount: number
  listRef: RefObject<FlatList<PlaylistListItemData> | null>
}) => {
  const { containerProps, getRowFocus, handleScrollToIndexFailed, listFocusModel } =
    useListFocusRows({
      elementCount,
      elementsPerRow: 1,
      enableDpadGate: true,
      enableHeaderFocusEscape: true,
      listRef,
    })
  const isFocused = useIsFocused()
  useDpadListFocusBack(listFocusModel)
  useExitListOnBlur(listFocusModel, isFocused)
  const listScrollEnabled = useListScrollEnabled(listFocusModel)

  return {
    containerProps,
    getRowFocus,
    handleScrollToIndexFailed,
    listFocusModel,
    listScrollEnabled,
  }
}
