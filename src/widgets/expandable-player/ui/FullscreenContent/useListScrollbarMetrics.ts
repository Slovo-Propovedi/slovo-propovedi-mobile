import { useCallback, useState } from 'react'
import { type LayoutChangeEvent } from 'react-native'

interface ListScrollbarMetrics {
  contentHeight: number
  handleContentSizeChange: (width: number, height: number) => void
  handleLayout: (event: LayoutChangeEvent) => void
  viewportHeight: number
}

/**
 * Measures the viewport and content height of one player list for its custom
 * scrollbar thumb. Layout reports are forwarded to the caller's own layout
 * handler (focus viewport / sticky measurements) so the list keeps a single
 * native layout callback.
 * @param onListLayout - Existing layout handler of the list, if any.
 */
export const useListScrollbarMetrics = (
  onListLayout?: (event: LayoutChangeEvent) => void,
): ListScrollbarMetrics => {
  const [contentHeight, setContentHeight] = useState(0)
  const [viewportHeight, setViewportHeight] = useState(0)
  const handleContentSizeChange = useCallback((_width: number, height: number) => {
    if (!Number.isFinite(height)) return
    setContentHeight(current => (current === height ? current : height))
  }, [])
  const handleLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const { height } = event.nativeEvent.layout
      if (Number.isFinite(height))
        setViewportHeight(current => (current === height ? current : height))

      onListLayout?.(event)
    },
    [onListLayout],
  )

  return { contentHeight, handleContentSizeChange, handleLayout, viewportHeight }
}
