import { useIsFocused } from 'expo-router'
import { type RefObject, useMemo } from 'react'
import { type FlatList } from 'react-native'
import {
  type ListFocusScrollHandle,
  useListFocusRows,
  useListScrollEnabled,
} from 'shared/lib/list-focus-rows'
import { useDpadListFocusBack, useExitListOnBlur } from 'shared/lib/list-navigation'
import { useThemedScrollThumbColor } from 'shared/lib/scrollbar-tint'
import { type PlaylistListItemData } from '../model'

// A list with the trailing create row adds one roving stop after its rows.
const FOOTER_STOP_COUNT = 1

/**
 * Roving list-focus wiring of the playlist list: one stop per row plus an
 * optional trailing footer stop, Back exit, screen-focus exit and TV scroll
 * gating. The footer scroll target maps to scroll-to-end (FlatList indices
 * cover data rows only).
 * @param params - List geometry and FlatList handle.
 * @param params.elementCount - Number of playlist rows (without footer).
 * @param params.hasFooter - Whether the create-row footer is a roving member.
 * @param params.listRef - FlatList ref used for scroll-into-view.
 * @returns Container props, row gate factory, scroll failure handler and scroll switch.
 */
export const usePlaylistListFocus = ({
  elementCount,
  hasFooter = false,
  listRef,
}: {
  elementCount: number
  hasFooter?: boolean
  listRef: RefObject<FlatList<PlaylistListItemData> | null>
}) => {
  useThemedScrollThumbColor(listRef)
  const footerIndex = hasFooter ? elementCount : undefined
  const totalStops = elementCount + (hasFooter ? FOOTER_STOP_COUNT : 0)
  const focusListRef = useMemo<RefObject<ListFocusScrollHandle | null>>(
    () => ({
      current: {
        scrollToIndex: params => {
          if (footerIndex !== undefined && params.index === footerIndex) {
            listRef.current?.scrollToEnd({ animated: params.animated })

            return
          }
          listRef.current?.scrollToIndex(params)
        },
        scrollToOffset: params => listRef.current?.scrollToOffset(params),
      },
    }),
    [footerIndex, listRef],
  )
  const { containerProps, getRowFocus, handleScrollToIndexFailed, listFocusModel } =
    useListFocusRows({
      elementCount: totalStops,
      elementsPerRow: 1,
      enableDpadGate: true,
      enableHeaderFocusEscape: true,
      listRef: focusListRef,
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
