import { type SliderFocusHandle } from './sliderFocus.types'

interface SliderKeyEventLike {
  key: string
  preventDefault: () => void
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
 * Web header ArrowDown: enters this slider at its first card. Other keys and
 * a suspended slider stay untouched.
 * @param event - Header keydown candidate.
 * @param handle - Published slider focus handle (null before list mounts).
 * @param isSuspended - Expanded player owns the arrows.
 * @returns True when the header consumed the key.
 */
export const handleSliderTitleKeyDown = (
  event: unknown,
  handle: null | SliderFocusHandle,
  isSuspended: boolean,
): boolean => {
  if (isSuspended) return false
  if (!isSliderKeyEvent(event) || event.key !== 'ArrowDown') return false
  if (!handle || handle.itemCount === 0) return false
  handle.focusItem(0)
  consumeSliderKeyEvent(event)

  return true
}
