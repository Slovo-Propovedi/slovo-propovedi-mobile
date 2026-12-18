import { useCallback } from 'react'
import { type SliderFocusDirection, type SliderFocusHandle } from './sliderFocus.types'
import { getSliderFocusTarget } from './sliderFocusTarget'
import { consumeSliderKeyEvent, isSliderKeyEvent } from './sliderKeyEvent'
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

const focusNode = (node: null | unknown): boolean => {
  if (typeof node !== 'object' || node === null) return false
  const focus = Reflect.get(node, 'focus')
  if (typeof focus !== 'function') return false
  focus.call(node)

  return true
}

const handleVerticalBoundary = (
  handle: SliderFocusHandle,
  event: unknown,
  currentIndex: number,
  direction: SliderFocusDirection,
): void => {
  if (direction === 'up' && currentIndex === 0) handle.focusTitle?.(event)
  if (direction !== 'down' || currentIndex !== handle.itemCount - 1) return
  const nextTitle = handle.getAdjacentTitle?.(event, 'next')
  if (nextTitle !== null && nextTitle !== undefined) focusNode(nextTitle)
}

/**
 * Web-only arrow model: Left/Right rove real DOM focus across the cards of
 * this slider (clamped at both ends), Up from the first card reaches its
 * section header, Down from the last card reaches the next section header.
 * @param options - Focus handle and suspension flag.
 * @param options.focusHandleRef - Published slider focus handle.
 * @param options.isSuspended - Expanded player owns the arrow keys.
 * @returns Slider root keydown props.
 */
export const useSliderKeyboardNavigation = ({
  focusHandleRef,
  isSuspended,
}: SliderKeyboardNavigationOptions): SliderKeyboardNavigationProps => {
  const onKeyDown = useCallback(
    (event: unknown) => {
      if (isSuspended || !isSliderKeyEvent(event)) return
      const handle = focusHandleRef.current
      if (!handle) return
      if (event.key === 'Tab' && event.shiftKey !== true) {
        const currentIndex = handle.findItemIndex(event.target)
        if (currentIndex === null) return
        const nextTitle = handle.getAdjacentTitle?.(event.target, 'next')
        if (nextTitle === null || nextTitle === undefined) return
        if (!focusNode(nextTitle)) return
        consumeSliderKeyEvent(event)

        return
      }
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
      else handleVerticalBoundary(handle, event.target, currentIndex, direction)

      // Clamp inside the group at every boundary: the page must not scroll.
      consumeSliderKeyEvent(event)
    },
    [focusHandleRef, isSuspended],
  )

  return { onKeyDown }
}
