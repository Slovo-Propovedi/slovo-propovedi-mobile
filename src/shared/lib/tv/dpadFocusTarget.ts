import { type Ref } from 'react'
import { type FocusEvent, type ViewInstance } from 'react-native'

/**
 * Native D-pad routing of one control inside a gated roving group. Mirrors the
 * native fields of `ListFocusGate`: a widget gate spreads these onto the
 * underlying PressableButton-based control, and `ref` lets the gate wire
 * explicit nextFocus routes and one-shot focus requests.
 */
export interface DpadFocusTarget {
  focusable?: boolean
  hasTVPreferredFocus?: boolean
  nextFocusDown?: number
  nextFocusLeft?: number
  nextFocusRight?: number
  nextFocusUp?: number
  onBlur?: (event: FocusEvent) => void
  onFocus?: (event: FocusEvent) => void
  ref?: Ref<ViewInstance>
}
