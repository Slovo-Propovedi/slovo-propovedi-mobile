import { type SliderFocusHandle } from './sliderFocus.types'

interface SliderKeyEventLike {
  key: string
  preventDefault: () => void
  shiftKey?: boolean
  stopPropagation?: () => void
  target?: unknown
}

// react-native-web hands the raw DOM KeyboardEvent to View.onKeyDown; parse it
// at the boundary instead of trusting untyped props downstream.
export const isSliderKeyEvent = (event: unknown): event is SliderKeyEventLike => {
  if (typeof event !== 'object' || event === null) return false
  if (!('key' in event) || !('preventDefault' in event)) return false

  return typeof event.key === 'string' && typeof event.preventDefault === 'function'
}

export const consumeSliderKeyEvent = (event: SliderKeyEventLike): void => {
  event.preventDefault()
  event.stopPropagation?.()
}

/**
 * Web header keys: ArrowDown enters this slider at its first card, Tab exits to
 * the mini-player pill (the chip's «Tab — к плееру» contract). Shift+Tab and
 * other keys stay with the natural DOM order and the page cycle.
 * @param event - Header keydown candidate.
 * @param handle - Published slider focus handle (null before list mounts).
 * @param isSuspended - Expanded player owns the arrows.
 * @param focusPill - Registered web focus action for the mini pill.
 * @returns True when the header consumed the key.
 */
export const handleSliderTitleKeyDown = (
  event: unknown,
  handle: null | SliderFocusHandle,
  isSuspended: boolean,
  focusPill: (() => boolean) | null,
): boolean => {
  if (isSuspended) return false
  if (!isSliderKeyEvent(event)) return false
  if (!handle || handle.itemCount === 0) return false
  if (event.key === 'ArrowDown') {
    handle.focusItem(0)
    consumeSliderKeyEvent(event)

    return true
  }
  if (event.key === 'Tab' && event.shiftKey !== true) {
    if (focusPill === null || !focusPill()) return false
    consumeSliderKeyEvent(event)

    return true
  }

  return false
}
