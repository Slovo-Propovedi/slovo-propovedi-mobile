import { useCallback, useState } from 'react'
import { type LayoutChangeEvent } from 'react-native'
import { useListFocusViewportMeasurement } from 'shared/ui'

// Tracks the queue's visible viewport for the container ring/hint chip and the
// mount-layout flag the inline auto-scroll waits for.
export const usePlaylistInlineListLayout = () => {
  const [isLaidOut, setIsLaidOut] = useState(false)
  const { onLayout: reportViewportLayout, viewport } = useListFocusViewportMeasurement()
  const handleListLayout = useCallback(
    (event: LayoutChangeEvent) => {
      reportViewportLayout(event)
      setIsLaidOut(true)
    },
    [reportViewportLayout],
  )

  return { handleListLayout, isLaidOut, viewport }
}
