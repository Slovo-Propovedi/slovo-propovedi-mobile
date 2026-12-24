import { useMemo } from 'react'
import { type FlatList, type ViewInstance } from 'react-native'
import { useMergedRef } from 'shared/lib/hooks/useMergedRef'
import { type ListFocusScrollHandle, useListFocusRows } from 'shared/lib/list-focus-rows'
import { useSheetContainerUpFocus } from 'shared/lib/list-navigation'
import { QUEUE_HEADER_ITEMS, type QueueItem } from './playlistQueueData'
import { usePlaylistInlineListFocusLayer } from './usePlaylistInlineListFocusLayer'

// A queue row owns two roving stops: the row itself and its ⋯ menu trigger.
const ROVE_STOPS_PER_ROW = 2
const ignoreRef = () => {}

/**
 * List-focus wiring of the inline queue: roving keyboard stops on web and the
 * opt-in native TV gate on a D-pad device — header-offset index mapping, the
 * entry press target and the roved-row scroll retry. The model is published to
 * the player back cascade.
 * @param params - Queue geometry and the scroll-owner probe of the list.
 * @param params.isUserScrolling - Probe of a drag/fling owning the offset.
 * @param params.listRef - The queue's one list handle.
 * @param params.rowCount - Continuation rows in the queue (header cells excluded).
 * @param params.sheetContainerRef - External ref for the web focus handoff.
 */
export const usePlaylistInlineKeyboardFocus = ({
  isUserScrolling,
  listRef,
  rowCount,
  sheetContainerRef,
}: {
  isUserScrolling: () => boolean
  listRef: React.RefObject<FlatList<QueueItem> | null>
  rowCount: number
  sheetContainerRef?: React.RefObject<null | ViewInstance>
}) => {
  const listHandle = useMemo<React.RefObject<ListFocusScrollHandle | null>>(
    () => ({
      current: {
        scrollToIndex: params => listRef.current?.scrollToIndex(params),
        scrollToOffset: params => listRef.current?.scrollToOffset(params),
      },
    }),
    [listRef],
  )

  const { containerProps, getRowFocus, handleScrollToIndexFailed, listFocusModel } =
    useListFocusRows({
      elementCount: rowCount * ROVE_STOPS_PER_ROW,
      elementsPerRow: ROVE_STOPS_PER_ROW,
      enableDpadGate: true,
      enableSheetChain: true,
      isScrollSuppressed: isUserScrolling,
      listRef: listHandle,
      rememberEntry: true,
      rowIndexOffset: QUEUE_HEADER_ITEMS,
    })
  usePlaylistInlineListFocusLayer(listFocusModel)
  useSheetContainerUpFocus(listFocusModel)
  const containerRef = useMergedRef(containerProps.ref ?? ignoreRef, sheetContainerRef ?? ignoreRef)

  return {
    containerProps: { ...containerProps, ref: containerRef },
    getRowFocus,
    handleScrollToIndexFailed,
    listFocusModel,
  }
}
