import { type FocusEvent, type ViewInstance } from 'react-native'

export interface ListFocusContainerBindings {
  /**
   * Native D-pad platforms only: present while this surface opts into D-pad
   * entry, absent on web and iOS, where the container stays a plain
   * non-pressable `View`.
   */
  keyTarget?: ListFocusKeyTarget
  onKeyDown: (event: unknown) => void
  ref?: (node: null | ViewInstance) => void
}

// Native D-pad container binding: while the list is closed the container itself
// is the only focusable element, and OK/Enter on it enters the list. The press
// here is the fork's remote key press (`topPressIn`/`topPressOut` dispatched on
// ENTER/DPAD_CENTER of the focused view), never a touch gesture: the container
// stays inert to fingers so a swipe or tap over the list keeps scrolling it.
export interface ListFocusKeyTarget {
  focusable: boolean
  /** One-shot restore request after Back exit: move native focus onto the wrapper. */
  focusRestoreRequest: boolean
  hasTVPreferredFocus: boolean
  nextFocusDown?: number
  nextFocusLeft?: number
  nextFocusRight?: number
  nextFocusUp?: number
  onBlur: (event?: FocusEvent) => void
  onFocus: (event?: FocusEvent) => void
  onPressIn: () => void
  onPressOut: () => void
  /** The unentered wrapper holds focus: paint the container focus ring. */
  showFocusRing: boolean
}
