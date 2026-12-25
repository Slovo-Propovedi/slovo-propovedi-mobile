import { useCallback } from 'react'
import { focusDomNode } from '../../../lib/tab-cycle/webTabCycle.dom'
import { findSliderEdgeTitleNode } from './sliderAdjacentTitle'
import { type SliderFocusDirection, type SliderFocusHandle } from './sliderFocus.types'
import { getSliderFocusTarget } from './sliderFocusTarget'
import { consumeSliderKeyEvent, handleSliderTabKey, isSliderKeyEvent } from './sliderKeyEvent'
import { type SliderTabExit } from './sliderTabExit.types'
import { exitSliderRegionBackward, exitSliderRegionForward } from './sliderTabExits'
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

const DEFAULT_TAB_EXIT: SliderTabExit = {
  exitBackward: exitSliderRegionBackward,
  exitForward: exitSliderRegionForward,
  focusPill: null,
}

const handleVerticalBoundary = (
  handle: SliderFocusHandle,
  target: unknown,
  direction: SliderFocusDirection,
): void => {
  if (direction === 'up') {
    handle.focusTitle?.(target)

    return
  }
  if (direction !== 'down') return
  const nextTitle = handle.getAdjacentTitle?.(target, 'next')
  if (nextTitle !== null && nextTitle !== undefined) {
    focusDomNode(nextTitle)

    return
  }
  // Outer boundary of the whole sliders block: the last slider's last card
  // wraps to the first slider's header.
  focusDomNode(findSliderEdgeTitleNode(target, 'first'))
}

/**
 * Web-only arrow model: Left/Right rove real DOM focus across the cards of
 * this slider only, wrapping at the row ends (first ↔ last card — never
 * crossing to another slider); Up from any card at the top row reaches its own section header,
 * Down from any card at the bottom row reaches the next section header (the
 * last slider's last card wraps to the first slider's header). Tab leaves
 * the region (pill, else forward outside).
 * @param options - Focus handle, suspension flag and region tab exits.
 * @param options.focusHandleRef - Published slider focus handle.
 * @param options.isSuspended - Expanded player owns the arrow keys.
 * @param options.tabExit - Region tab-exit callables.
 * @returns Slider root keydown props.
 */
export const useSliderKeyboardNavigation = ({
  focusHandleRef,
  isSuspended,
  tabExit = DEFAULT_TAB_EXIT,
}: SliderKeyboardNavigationOptions): SliderKeyboardNavigationProps => {
  const onKeyDown = useCallback(
    (event: unknown) => {
      const suspended = typeof isSuspended === 'function' ? isSuspended() : isSuspended
      if (suspended || !isSliderKeyEvent(event)) return
      if (event.key === 'Tab') {
        handleSliderTabKey(event, tabExit)

        return
      }
      const handle = focusHandleRef.current
      if (!handle) return
      const direction = KEY_DIRECTIONS[event.key]
      if (direction === undefined) return
      const currentIndex = handle.findItemIndex(event.target)
      if (currentIndex === null) return
      const targetIndex = getSliderFocusTarget({
        columnCount: handle.columnCount,
        currentIndex,
        direction,
        itemCount: handle.itemCount,
        rows: handle.rows,
      })
      if (targetIndex !== null) handle.focusItem(targetIndex)
      else handleVerticalBoundary(handle, event.target, direction)

      // Clamp inside the group at every boundary: the page must not scroll.
      consumeSliderKeyEvent(event)
    },
    [focusHandleRef, isSuspended, tabExit],
  )

  return { onKeyDown }
}
