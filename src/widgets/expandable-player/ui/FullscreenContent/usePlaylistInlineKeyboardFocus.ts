import { useCallback, useMemo, useRef } from 'react'
import { type FlatList, type ViewInstance } from 'react-native'
import { useMergedRef } from 'shared/lib/hooks/useMergedRef'
import {
  type ListFocusScrollHandle,
  type ScrollToIndexFailure,
  useListFocusRows,
} from 'shared/lib/list-focus-rows'
import { useSheetContainerUpFocus } from 'shared/lib/list-navigation'
import { QUEUE_HEADER_ITEMS, type QueueItem } from './playlistQueueData'
import { usePlaylistInlineListFocusLayer } from './usePlaylistInlineListFocusLayer'

// A queue row owns two roving stops: the row itself and its ⋯ menu trigger.
const ROVE_STOPS_PER_ROW = 2
const ignoreRef = () => {}

/**
 * List-focus wiring of the inline queue: roving keyboard stops on web and the
 * opt-in native TV gate on a D-pad device — header-offset index mapping, the
 * entry press target and the failure arbitration between the mount auto-scroll
 * and the rove. The model is published to the player back cascade.
 * @param params - Queue geometry and the two scroll owners of the list.
 * @param params.autoScrollFailure - The mount auto-scroll's retry.
 * @param params.isUserScrolling - Probe of a drag/fling owning the offset.
 * @param params.listRef - The queue's one list handle.
 * @param params.rowCount - Track rows in the queue (header cells excluded).
 * @param params.sheetContainerRef - External ref for the web focus handoff.
 */
export const usePlaylistInlineKeyboardFocus = ({
  autoScrollFailure,
  isUserScrolling,
  listRef,
  rowCount,
  sheetContainerRef,
}: {
  autoScrollFailure: (failure: ScrollToIndexFailure) => void
  isUserScrolling: () => boolean
  listRef: React.RefObject<FlatList<QueueItem> | null>
  rowCount: number
  sheetContainerRef?: React.RefObject<null | ViewInstance>
}) => {
  const roveOwnsScrollRef = useRef(false)

  // The rove scroll rides the same list handle, flagged so a scroll failure is
  // retried on the roved row instead of being re-centred by the auto-scroll.
  const roveListRef = useMemo<React.RefObject<ListFocusScrollHandle | null>>(
    () => ({
      current: {
        scrollToIndex: params => {
          roveOwnsScrollRef.current = true
          listRef.current?.scrollToIndex(params)
        },
        scrollToOffset: params => listRef.current?.scrollToOffset(params),
      },
    }),
    [listRef],
  )

  const {
    containerProps,
    getRowFocus,
    handleScrollToIndexFailed: retryRovedRow,
    listFocusModel,
  } = useListFocusRows({
    elementCount: rowCount * ROVE_STOPS_PER_ROW,
    elementsPerRow: ROVE_STOPS_PER_ROW,
    enableDpadGate: true,
    enableSheetChain: true,
    isScrollSuppressed: isUserScrolling,
    listRef: roveListRef,
    rememberEntry: true,
    rowIndexOffset: QUEUE_HEADER_ITEMS,
  })
  usePlaylistInlineListFocusLayer(listFocusModel)
  useSheetContainerUpFocus(listFocusModel)
  const containerRef = useMergedRef(containerProps.ref ?? ignoreRef, sheetContainerRef ?? ignoreRef)

  const handleScrollToIndexFailed = useCallback(
    (failure: ScrollToIndexFailure) => {
      // Once the user roved, the roved row is the scroll intent: retrying the
      // mount target here would yank the user back to the current track.
      if (roveOwnsScrollRef.current) retryRovedRow(failure)
      else autoScrollFailure(failure)
    },
    [autoScrollFailure, retryRovedRow],
  )

  return {
    containerProps: { ...containerProps, ref: containerRef },
    getRowFocus,
    handleScrollToIndexFailed,
    listFocusModel,
  }
}
