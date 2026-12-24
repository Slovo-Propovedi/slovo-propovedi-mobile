import { isTVPlatform } from 'shared/lib/tv'
import { useListFocusViewportMeasurement } from 'shared/ui'
import { PLAYLIST_INLINE_FOCUS_RING_INSET } from './PlaylistInlineView.styles'

// Tracks the queue's visible viewport for the container ring and hint chip. On
// TV the closed list cannot scroll, so the measured header and info blocks are
// trimmed from the viewport top; other platforms keep the top of the viewport
// (they scroll while closed). The ring frame is inset horizontally on every
// platform so its stroke stays inside the full-bleed scroll edges instead of
// being clipped by them.
export const usePlaylistInlineListLayout = (headerBlockHeight = 0) => {
  const topInset =
    isTVPlatform() && Number.isFinite(headerBlockHeight) ? Math.max(headerBlockHeight, 0) : 0
  const { onLayout: handleListLayout, viewport } = useListFocusViewportMeasurement(
    topInset,
    PLAYLIST_INLINE_FOCUS_RING_INSET,
  )

  return { handleListLayout, viewport }
}
