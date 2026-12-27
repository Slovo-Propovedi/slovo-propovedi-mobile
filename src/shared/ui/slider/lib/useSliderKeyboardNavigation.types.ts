import { type SliderFocusHandleRef } from './sliderFocus.types'
import { type SliderTabExit } from './sliderTabExit.types'

export interface SliderKeyboardNavigationOptions {
  /** Focus-roving handle published by the slider list; null until it mounts. */
  focusHandleRef: SliderFocusHandleRef
  /**
   * Another surface (the expanded player) owns the arrow keys. A getter is
   * read per event so pages need no render subscription for the expand flip.
   */
  isSuspended: (() => boolean) | boolean
  /** Web region tab exits (pill and outside-region boundaries). */
  tabExit?: SliderTabExit
}

export interface SliderKeyboardNavigationProps {
  onKeyDown?: (event: unknown) => void
}
