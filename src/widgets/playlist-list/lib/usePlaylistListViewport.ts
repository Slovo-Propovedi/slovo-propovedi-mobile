import { useCallback, useState } from 'react'
import { type LayoutChangeEvent } from 'react-native'
import { isTVPlatform } from 'shared/lib/tv'
import { useListFocusViewportMeasurement } from 'shared/ui'
import { TITLE_TOP_GAP } from './useCollapsingHeader'

// Viewport of the playlist list for the container focus ring and hint chip.
// On TV the closed list cannot scroll, so the content header (chrome reserve +
// title + hairline) is a stable band above the rows: its measured height trims
// the viewport top so the ring encloses the list rows, not the header. Other
// platforms can scroll while closed, where a static inset would drift.
export const usePlaylistListViewport = (headerHeight: number) => {
  const [contentHeaderHeight, setContentHeaderHeight] = useState(0)
  const handleHeaderLayout = useCallback((event: LayoutChangeEvent) => {
    const height = event.nativeEvent.layout.height
    if (!Number.isFinite(height)) return
    setContentHeaderHeight(current => (current === height ? current : height))
  }, [])
  const topInset = isTVPlatform() ? headerHeight + TITLE_TOP_GAP + contentHeaderHeight : 0
  const { onLayout, viewport } = useListFocusViewportMeasurement(topInset)

  return { handleHeaderLayout, onLayout, viewport }
}
