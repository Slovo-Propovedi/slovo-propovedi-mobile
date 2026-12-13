import { useCallback, useMemo, useRef } from 'react'
import { type FlatList } from 'react-native'
import {
  type ListFocusScrollHandle,
  type ScrollToIndexFailure,
  useListFocusRows,
} from 'shared/lib/list-focus-rows'
import { QUEUE_HEADER_ITEMS, type QueueItem } from './playlistQueueData'

// A queue row owns two roving stops: the row itself and its ⋯ menu trigger.
const ROVE_STOPS_PER_ROW = 2

/**
 * Keyboard wiring of the inline queue (web; inert on native): roving stops over
 * the queue rows, the header-offset index mapping and the failure arbitration
 * between the mount auto-scroll and the rove.
 * @param params - Queue geometry and the two scroll owners of the list.
 * @param params.autoScrollFailure - The mount auto-scroll's retry.
 * @param params.isUserScrolling - Probe of a drag/fling owning the offset.
 * @param params.listRef - The queue's one list handle.
 * @param params.rowCount - Track rows in the queue (header cells excluded).
 */
export const usePlaylistInlineKeyboardFocus = ({
  autoScrollFailure,
  isUserScrolling,
  listRef,
  rowCount,
}: {
  autoScrollFailure: (failure: ScrollToIndexFailure) => void
  isUserScrolling: () => boolean
  listRef: React.RefObject<FlatList<QueueItem> | null>
  rowCount: number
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
  } = useListFocusRows({
    elementCount: rowCount * ROVE_STOPS_PER_ROW,
    elementsPerRow: ROVE_STOPS_PER_ROW,
    isScrollSuppressed: isUserScrolling,
    listRef: roveListRef,
    rowIndexOffset: QUEUE_HEADER_ITEMS,
  })

  const handleScrollToIndexFailed = useCallback(
    (failure: ScrollToIndexFailure) => {
      // Once the user roved, the roved row is the scroll intent: retrying the
      // mount target here would yank the user back to the current track.
      if (roveOwnsScrollRef.current) retryRovedRow(failure)
      else autoScrollFailure(failure)
    },
    [autoScrollFailure, retryRovedRow],
  )

  return { containerProps, getRowFocus, handleScrollToIndexFailed }
}
