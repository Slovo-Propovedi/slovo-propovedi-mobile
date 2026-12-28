import { useCallback, useLayoutEffect, useState } from 'react'
import { type LayoutChangeEvent } from 'react-native'
import { type SharedValue, useSharedValue } from 'react-native-reanimated'
import { queuePagerPageHeightSv } from '../../model/queuePagerState'

interface QueuePagerPageHeight {
  handleClipLayout: (event: LayoutChangeEvent) => void
  pageHeight: number
  pageHeightSv: SharedValue<number>
}

/**
 * Page height of the queue pager: seeded from the window so the first commit
 * lays the pages out at a real height, replaced by the measured clip height,
 * and mirrored to the shared channel the persistent queue layers read for
 * their pager-column travel and bottom clip.
 * @param initialHeight - Seeded page height (window height, at least 1).
 */
export const useQueuePagerPageHeight = (initialHeight: number): QueuePagerPageHeight => {
  const [pageHeight, setPageHeight] = useState(initialHeight)
  const pageHeightSv = useSharedValue(initialHeight)
  const handleClipLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const { height } = event.nativeEvent.layout
      if (!Number.isFinite(height) || height <= 0) return
      setPageHeight(current => (current === height ? current : height))
      // eslint-disable-next-line react-hooks/immutability -- Reanimated shared value: intentional measurement write
      pageHeightSv.value = height
    },
    [pageHeightSv],
  )
  useLayoutEffect(() => {
    queuePagerPageHeightSv.value = pageHeight
  }, [pageHeight])

  return { handleClipLayout, pageHeight, pageHeightSv }
}
