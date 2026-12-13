import { useCallback } from 'react'
import { type SliderFocusDirection } from './sliderFocus.types'
import { getSliderFocusTarget } from './sliderFocusTarget'
import {
  type SliderKeyboardNavigationOptions,
  type SliderKeyboardNavigationProps,
} from './useSliderKeyboardNavigation.types'

const KEY_DIRECTIONS: Record<string, SliderFocusDirection> = {
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
}

interface SliderKeyEvent {
  key: string
  preventDefault: () => void
  stopPropagation?: () => void
  target?: unknown
}

// react-native-web hands the raw DOM KeyboardEvent to View.onKeyDown; parse it
// at the boundary instead of trusting untyped props downstream.
const isSliderKeyEvent = (event: unknown): event is SliderKeyEvent => {
  if (typeof event !== 'object' || event === null) return false
  if (!('key' in event) || !('preventDefault' in event)) return false

  return typeof event.key === 'string' && typeof event.preventDefault === 'function'
}

// Web-only: the arrows rove real DOM focus across slides (right/left between
// columns, up/down inside one), and the list glides the target column in.
export const useSliderKeyboardNavigation = ({
  focusHandleRef,
  isSuspended,
}: SliderKeyboardNavigationOptions): SliderKeyboardNavigationProps => {
  const onKeyDown = useCallback(
    (event: unknown) => {
      // The expanded player owns the arrows: stay inert and let the event reach it.
      if (isSuspended) return
      if (!isSliderKeyEvent(event)) return
      const direction = KEY_DIRECTIONS[event.key]
      if (direction === undefined) return
      const handle = focusHandleRef.current
      if (!handle) return
      // Keys pressed outside a slide (e.g. on the scroller itself) stay unhandled.
      const currentIndex = handle.findItemIndex(event.target)
      if (currentIndex === null) return
      const targetIndex = getSliderFocusTarget({
        columnCount: handle.columnCount,
        currentIndex,
        direction,
        itemCount: handle.itemCount,
        rows: handle.rows,
      })
      // At the end of the run the key belongs to the page, not to the slider.
      if (targetIndex === null) return

      handle.focusItem(targetIndex)
      // Stop the browser's page scroll and the window-level player shortcuts
      // from acting on a key the slider already handled.
      event.preventDefault()
      event.stopPropagation?.()
    },
    [focusHandleRef, isSuspended],
  )

  return { onKeyDown }
}
