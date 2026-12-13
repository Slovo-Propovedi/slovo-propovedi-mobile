// Keys the list gate owns. Shift+Tab carries the same key with a backward intent.
export const ENTER_KEY = 'Tab'
export const NEXT_KEY = 'ArrowDown'
export const PREVIOUS_KEY = 'ArrowUp'

interface ListFocusKeyEvent {
  key: string
  preventDefault: () => void
  shiftKey: boolean
  stopPropagation?: () => void
}

// react-native-web hands the raw DOM KeyboardEvent to View.onKeyDown; parse it
// at the boundary instead of trusting untyped props downstream.
export const isListFocusKeyEvent = (event: unknown): event is ListFocusKeyEvent => {
  if (typeof event !== 'object' || event === null) return false
  if (!('key' in event) || !('preventDefault' in event) || !('shiftKey' in event)) return false

  return (
    typeof event.key === 'string' &&
    typeof event.preventDefault === 'function' &&
    typeof event.shiftKey === 'boolean'
  )
}

// A handled list key stays out of window-level player shortcuts (seek, Space).
export const consumeKeyEvent = (event: ListFocusKeyEvent) => event.stopPropagation?.()
