import { type SliderFocusHandle } from './sliderFocus.types'
import { type SliderTabExit } from './sliderTabExit.types'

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
 * Shared Tab semantics of the sliders region: Tab exits to the mini-player
 * pill (else out of the region forward); Shift+Tab exits backward to the
 * page cluster's last control (natural backward move when the page has no
 * chrome stops). The region never roves internally by Tab.
 * @param event - Keydown candidate from a slider header or card.
 * @param tabExit - Region exit callables wired at the slider root.
 * @returns True when the handler consumed the key.
 */
export const handleSliderTabKey = (event: unknown, tabExit: SliderTabExit): boolean => {
  if (!isSliderKeyEvent(event)) return false
  if (event.shiftKey === true) {
    if (!tabExit.exitBackward()) return false
    consumeSliderKeyEvent(event)

    return true
  }
  if (tabExit.focusPill !== null && tabExit.focusPill()) {
    consumeSliderKeyEvent(event)

    return true
  }
  if (!tabExit.exitForward(event.target)) return false
  consumeSliderKeyEvent(event)

  return true
}

/**
 * Web header keys: ArrowDown enters this slider at its remembered card,
 * ArrowUp reaches the previous slider's remembered card (or header); Tab and
 * Shift+Tab leave the region through the shared exit semantics.
 * @param event - Header keydown candidate.
 * @param handle - Published slider focus handle (null before list mounts).
 * @param isSuspended - Expanded player owns the arrows.
 * @param tabExit - Region tab-exit callables.
 * @returns True when the header consumed the key.
 */
export const handleSliderTitleKeyDown = (
  event: unknown,
  handle: null | SliderFocusHandle,
  isSuspended: boolean,
  tabExit: SliderTabExit,
): boolean => {
  if (isSuspended) return false
  if (!isSliderKeyEvent(event)) return false
  if (event.key === 'Tab') return handleSliderTabKey(event, tabExit)
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    // Horizontal arrows do nothing on a section header: consume so the page
    // neither scrolls nor acts, and keep focus where it is.
    consumeSliderKeyEvent(event)

    return true
  }
  if (!handle || handle.itemCount === 0) return false
  if (event.key === 'ArrowDown') {
    handle.focusEntry?.()
    consumeSliderKeyEvent(event)

    return true
  }
  if (event.key === 'ArrowUp') {
    handle.focusPreviousEntry?.(event.target)
    consumeSliderKeyEvent(event)

    return true
  }

  return false
}
