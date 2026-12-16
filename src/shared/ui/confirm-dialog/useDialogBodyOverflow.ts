import { useState } from 'react'
import { type LayoutChangeEvent } from 'react-native'

// Sub-pixel rounding must not flip a fitting body into scroll mode.
const OVERFLOW_TOLERANCE_PX = 1

/**
 * Tracks whether the dialog body overflows its measured viewport so the body
 * only becomes scrollable (and focusable on TV) when the dialog is genuinely
 * height-constrained.
 */
export const useDialogBodyOverflow = () => {
  const [contentHeight, setContentHeight] = useState(0)
  const [viewportHeight, setViewportHeight] = useState(0)
  const isOverflowing = viewportHeight > 0 && contentHeight > viewportHeight + OVERFLOW_TOLERANCE_PX

  return {
    isOverflowing,
    onContentSizeChange: (_contentWidth: number, height: number) => setContentHeight(height),
    onLayout: (event: LayoutChangeEvent) => setViewportHeight(event.nativeEvent.layout.height),
  }
}
