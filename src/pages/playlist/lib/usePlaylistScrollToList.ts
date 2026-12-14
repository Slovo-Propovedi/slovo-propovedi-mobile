import { useHeaderHeight } from 'expo-router/react-navigation'
import { useCallback, useRef, useState } from 'react'
import { type FlatList, type LayoutChangeEvent } from 'react-native'
import { PLAYLIST_CONTENT_GAP } from './searchPillStretch'

/**
 * Scrolls the playlist list past its header so only the sermon list is visible.
 *
 * The measured header (cover + info block + divider) is reduced by the native
 * header height and the shared content gap: the first row lands on the same
 * anchor line as the revealed search pill, just below the glass islands,
 * instead of flush under the transparent header.
 */
export const usePlaylistScrollToList = <ItemT>() => {
  const listRef = useRef<FlatList<ItemT>>(null)
  const [headerHeight, setHeaderHeight] = useState(0)
  const nativeHeaderHeight = useHeaderHeight()

  const handleHeaderLayout = useCallback((event: LayoutChangeEvent) => {
    const height = event.nativeEvent.layout.height
    if (!Number.isFinite(height)) return

    setHeaderHeight(height)
  }, [])

  const handleScrollToList = useCallback(() => {
    const safeNativeHeaderHeight = Number.isFinite(nativeHeaderHeight) ? nativeHeaderHeight : 0
    const offset = Math.max(headerHeight - (safeNativeHeaderHeight + PLAYLIST_CONTENT_GAP), 0)
    if (!Number.isFinite(offset)) return

    listRef.current?.scrollToOffset({ animated: true, offset })
  }, [headerHeight, nativeHeaderHeight])

  return { handleHeaderLayout, handleScrollToList, listRef }
}
