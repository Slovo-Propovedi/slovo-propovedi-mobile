import { type SliderFocusHandleRef } from './sliderFocus.types'

export interface SliderKeyboardNavigationOptions {
  /** Focus-roving handle published by the slider list; null until it mounts. */
  focusHandleRef: SliderFocusHandleRef
  /** Another surface (the expanded player) owns the arrow keys. */
  isSuspended: boolean
}

export interface SliderKeyboardNavigationProps {
  onKeyDown?: (event: unknown) => void
}
