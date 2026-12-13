import { type RefObject } from 'react'

const MAX_SCROLL_RETRIES = 6
const RETRY_BASE_DELAY_MS = 100

// Structural list handle: a FlatList satisfies it without the scroller binding
// to a concrete row type.
export interface ListFocusScrollHandle {
  scrollToIndex: (params: { animated?: boolean; index: number; viewPosition?: number }) => void
  scrollToOffset: (params: { animated?: boolean; offset: number }) => void
}

export interface ScrollToIndexFailure {
  averageItemLength: number
  index: number
}

/**
 * Scrolls the roved row into view with the inline queue's retry discipline:
 * estimate-first offset jump, then linear backoff until the cap.
 * @param listRef - Handle of the list the rove scrolls.
 * @returns Scroll, retry and disposal callbacks for one list instance.
 */
export const createRovedRowScroller = (listRef: RefObject<ListFocusScrollHandle | null>) => {
  let retryCount = 0
  let retryTimer: null | ReturnType<typeof setTimeout> = null

  const clearRetryTimer = () => {
    if (retryTimer !== null) clearTimeout(retryTimer)
    retryTimer = null
  }

  const scrollToRow = (rowIndex: number) => {
    clearRetryTimer()
    retryCount = 0
    if (rowIndex < 0) return
    listRef.current?.scrollToIndex({ animated: true, index: rowIndex, viewPosition: 0.5 })
  }

  const handleScrollToIndexFailed = (failure: ScrollToIndexFailure) => {
    // The row was never measured: jump by the estimate, then retry until the cap.
    listRef.current?.scrollToOffset({
      animated: false,
      offset: failure.averageItemLength * failure.index,
    })
    if (retryCount >= MAX_SCROLL_RETRIES) return

    const attempt = ++retryCount
    retryTimer = setTimeout(() => {
      listRef.current?.scrollToIndex({ animated: true, index: failure.index, viewPosition: 0.5 })
    }, RETRY_BASE_DELAY_MS * attempt)
  }

  return { dispose: clearRetryTimer, handleScrollToIndexFailed, scrollToRow }
}
