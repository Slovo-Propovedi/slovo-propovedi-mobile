import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { type FlatList } from 'react-native'
import { type PlaylistData } from 'entities/playlist'
import { createScrollScheduler } from '../PlaylistBottomSheet/scrollScheduler'
import { isOffsetNegligible } from './isOffsetNegligible'
import { PLAYLIST_INLINE_STICKY_BAND_HEIGHT } from './PlaylistInlineView.styles'
import { QUEUE_HEADER_ITEMS, type QueueItem } from './playlistQueueData'

const MAX_SCROLL_RETRIES = 6
const RETRY_BASE_DELAY_MS = 100

// The current row only has to clear the pinned band: the band's opaque backdrop
// copy hard-clips rows under it, so a row landing at its bottom edge is visible.
const CURRENT_ROW_VIEW_OFFSET = PLAYLIST_INLINE_STICKY_BAND_HEIGHT

interface UsePlaylistInlineScrollParams {
  currentAudioId: string | undefined
  listRef: React.RefObject<FlatList<QueueItem> | null>
  playlist: PlaylistData
}

/**
 * Auto-scroll of the inline queue: brings the current sermon into view once the
 * list mounts. Mirrors the sheet's nudge/retry discipline (two-frame nudge,
 * estimate jump, linear backoff, finger-in-control guards) without sheet coupling.
 * @param params - Current track, the plain FlatList handle and the queue.
 * @param params.currentAudioId - Current sermon id, target of the auto-scroll.
 * @param params.listRef - Plain FlatList handle to drive the scroll.
 * @param params.playlist - Queue whose row index is resolved.
 */
export const usePlaylistInlineScroll = ({
  currentAudioId,
  listRef,
  playlist,
}: UsePlaylistInlineScrollParams) => {
  const [scheduler] = useState(() => createScrollScheduler())
  const didScrollRef = useRef(false)
  const retryCountRef = useRef(0)
  const isDraggingRef = useRef(false)
  const isMomentumRef = useRef(false)

  const currentIndex = useMemo(
    () => playlist.sermons.findIndex(sermon => sermon.id === currentAudioId),
    [currentAudioId, playlist],
  )
  const currentIndexRef = useRef(currentIndex)
  useEffect(() => {
    currentIndexRef.current = currentIndex
  }, [currentIndex])

  useEffect(() => () => scheduler.clearAll(), [scheduler])

  const handleDragStart = useCallback(() => {
    isDraggingRef.current = true
  }, [])
  const handleDragEnd = useCallback(() => {
    isDraggingRef.current = false
  }, [])
  const handleMomentumStart = useCallback(() => {
    isMomentumRef.current = true
  }, [])
  const handleMomentumEnd = useCallback(() => {
    isMomentumRef.current = false
  }, [])

  // Another scroll owner (the rove) asks before moving the offset: while the
  // finger or a fling owns the list, programmatic scrolls must not fight it.
  const isUserScrolling = useCallback(() => isDraggingRef.current || isMomentumRef.current, [])

  const scrollToCurrent = useCallback(() => {
    if (currentIndex < 0) return
    // Near-top target is already visible at open — skip the correction jump.
    if (isOffsetNegligible(currentIndex)) return
    if (didScrollRef.current) return
    didScrollRef.current = true
    scheduler.scheduleNudge(() => {
      if (isDraggingRef.current || isMomentumRef.current) {
        // The user took control before the nudge fired — re-arm for a later layout.
        didScrollRef.current = false
        return
      }
      const index = currentIndexRef.current
      if (index < 0) return
      listRef.current?.scrollToIndex({
        animated: false,
        index: index + QUEUE_HEADER_ITEMS,
        // Keep the target row fully visible below the pinned band instead of
        // landing it under the band's hard clip.
        viewOffset: CURRENT_ROW_VIEW_OFFSET,
        viewPosition: 0,
      })
    })
  }, [currentIndex, listRef, scheduler])

  const handleScrollToIndexFailed = useCallback(
    (info: { averageItemLength: number; index: number }) => {
      // The finger is in control during a drag/fling — do not fight it.
      if (isDraggingRef.current || isMomentumRef.current) return
      // Estimate-first jump, then retry with linear backoff until the cap.
      listRef.current?.scrollToOffset({
        animated: false,
        offset: info.averageItemLength * info.index,
      })
      if (retryCountRef.current >= MAX_SCROLL_RETRIES) return
      const attempt = ++retryCountRef.current
      scheduler.scheduleTimer(() => {
        if (isDraggingRef.current || isMomentumRef.current) return
        const index = currentIndexRef.current
        if (index < 0) return
        listRef.current?.scrollToIndex({
          animated: false,
          index: index + QUEUE_HEADER_ITEMS,
          viewOffset: CURRENT_ROW_VIEW_OFFSET,
          viewPosition: 0,
        })
      }, RETRY_BASE_DELAY_MS * attempt)
    },
    [listRef, scheduler],
  )

  return {
    handleDragEnd,
    handleDragStart,
    handleMomentumEnd,
    handleMomentumStart,
    handleScrollToIndexFailed,
    isUserScrolling,
    scrollToCurrent,
  }
}
