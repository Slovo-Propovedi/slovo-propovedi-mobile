import { useHeaderHeight } from 'expo-router/react-navigation'
import { useCallback, useRef, useState } from 'react'
import { type FlatList, type FocusEvent, type LayoutChangeEvent, UIManager } from 'react-native'
import { resolveFocusEventTarget } from 'shared/lib/focus-visibility'
import {
  getChromeScrollTarget,
  getPlaylistAnchorOffset,
  getScrollToListOffset,
} from './playlistScrollOffsets'

/**
 * Scroll owner of the playlist page. The list scroll-into-view and the focused
 * chrome scroll share one anchor line below the floating tab bar/header: the
 * first row or the focused action button lands there instead of sitting under
 * the transparent chrome. Focus scrolling only reacts to focus events; scrolling
 * never re-triggers a focus change, and a newer focus request cancels an older
 * pending measurement so the two directions cannot fight.
 */
export const usePlaylistScrollToList = <ItemT>() => {
  const listRef = useRef<FlatList<ItemT>>(null)
  const [headerHeight, setHeaderHeight] = useState(0)
  const nativeHeaderHeight = useHeaderHeight()
  const anchorOffset = getPlaylistAnchorOffset(nativeHeaderHeight)
  const focusRequestRef = useRef(0)

  const handleHeaderLayout = useCallback((event: LayoutChangeEvent) => {
    const height = event.nativeEvent.layout.height
    if (!Number.isFinite(height)) return

    setHeaderHeight(height)
  }, [])

  const handleScrollToList = useCallback(() => {
    focusRequestRef.current += 1
    const offset = getScrollToListOffset(headerHeight, nativeHeaderHeight)
    listRef.current?.scrollToOffset({ animated: true, offset })
  }, [headerHeight, nativeHeaderHeight])

  const handleSearchFocus = useCallback(() => {
    focusRequestRef.current += 1
    listRef.current?.scrollToOffset({ animated: true, offset: 0 })
  }, [])

  const handleActionFocus = useCallback(
    (event?: FocusEvent) => {
      const viewId = resolveFocusEventTarget(event)
      if (viewId === null) return
      const list = listRef.current
      if (list === null) return
      const innerViewTag = list.getScrollResponder()?.getInnerViewNode()
      if (typeof innerViewTag !== 'number') return

      const requestId = focusRequestRef.current + 1
      focusRequestRef.current = requestId
      let contentY: null | number = null
      let windowY: null | number = null
      const scrollIfMeasured = () => {
        if (focusRequestRef.current !== requestId) return
        if (contentY === null || windowY === null) return
        const offset = getChromeScrollTarget({ anchorOffset, contentY, windowY })
        if (offset === null) return
        listRef.current?.scrollToOffset({ animated: true, offset })
      }

      UIManager.measureInWindow(viewId, (_x, y) => {
        windowY = y
        scrollIfMeasured()
      })
      UIManager.measureLayout(
        viewId,
        innerViewTag,
        () => {},
        (_x, y) => {
          contentY = y
          scrollIfMeasured()
        },
      )
    },
    [anchorOffset],
  )

  return { handleActionFocus, handleHeaderLayout, handleScrollToList, handleSearchFocus, listRef }
}
