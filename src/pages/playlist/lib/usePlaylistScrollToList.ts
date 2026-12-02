import { useCallback, useRef, useState } from 'react'
import { type FlatList, type LayoutChangeEvent } from 'react-native'

/**
 * Scrolls the playlist list past its header so only the sermon list is visible.
 *
 * The offset is measured from the header wrapper's layout (cover + info block
 * + divider), so it follows the capped cover height on every screen size
 * instead of hardcoding it.
 */
export const usePlaylistScrollToList = <ItemT>() => {
  const listRef = useRef<FlatList<ItemT>>(null)
  const [headerHeight, setHeaderHeight] = useState(0)

  const handleHeaderLayout = useCallback((event: LayoutChangeEvent) => {
    setHeaderHeight(event.nativeEvent.layout.height)
  }, [])

  const handleScrollToList = useCallback(() => {
    listRef.current?.scrollToOffset({ animated: true, offset: headerHeight })
  }, [headerHeight])

  return { handleHeaderLayout, handleScrollToList, listRef }
}
