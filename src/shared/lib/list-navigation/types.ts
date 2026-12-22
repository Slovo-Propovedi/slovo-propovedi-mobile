import { type Ref } from 'react'
import { type ViewInstance } from 'react-native'

// Roving bindings one flat list element receives on the web gate: its tab stop
// and the focus hook that keeps the model in step with real DOM focus.
export interface ListFocusElementBindings {
  /** The roving stop sits on this element (independent of display modality). */
  focused: boolean
  highlighted: boolean
  onFocus: () => void
  tabIndex: -1 | 0
}

// Opt-in keyboard/D-pad focus gate for a list row. `undefined` on a row means the
// list is not gated: the row keeps its platform default tab semantics.
export interface ListFocusGate {
  /** Row owns the roved stop of the entered list regardless of modality; the MENU key follows it. */
  focused?: boolean
  /** The row is the roved element and the input is keyboard/D-pad: paint the highlight. */
  highlighted: boolean
  /** Web: extra roving stops after the row itself, in flat rove order (drag handle, action, …). */
  memberStops?: ListFocusStopBindings[]
  /**
   * Web: the ⋯ trigger gained real focus (a click). While entered the list
   * re-anchors the rove on the menu's ordinal, like a click on the row.
   */
  menuOnFocus?: () => void
  /**
   * DOM node of the row's ⋯ trigger. The list runs this ref against the roved
   * menu stop so real focus follows the interleaved rove (web).
   */
  menuRef?: Ref<ViewInstance>
  /**
   * Roving tab stop of the row's ⋯ menu trigger. The menu is a separate stop in
   * the interleaved row → menu → next row sequence, so a gated row passes its
   * menu's own stop; without one the menu shares the row's stop.
   */
  menuTabIndex?: -1 | 0
  /**
   * Native D-pad platforms: focus state of the row itself. `undefined` fields
   * mean "keep the platform default", so an ungated platform keeps exactly the
   * pre-gate behavior.
   */
  native?: {
    /** The row may take focus with a non-touch input device. */
    focusable?: boolean
    /** Ask the focus engine to move onto this element (one entry render). */
    hasTVPreferredFocus?: boolean
    /** Native D-pad: explicit Down route (the next flat roving stop). */
    nextFocusDown?: number
    /** Native D-pad: explicit Left route. */
    nextFocusLeft?: number
    /** Native D-pad: explicit Right route (the row's ⋯ stop). */
    nextFocusRight?: number
    /** Native D-pad: explicit Up route (the previous flat roving stop). */
    nextFocusUp?: number
    /** The row gained native focus: the list records its ordinal. */
    onFocus?: () => void
  }
  /** Native D-pad platforms: focus state of the row's ⋯ trigger, its own stop. */
  nativeMenu?: {
    focusable?: boolean
    /** Native D-pad: explicit Down route (the next row). */
    nextFocusDown?: number
    /** Native D-pad: explicit Left route (the row stop). */
    nextFocusLeft?: number
    /** Native D-pad: explicit Right route. */
    nextFocusRight?: number
    /** Native D-pad: explicit Up route (the row stop). */
    nextFocusUp?: number
    /** The trigger gained native focus: the list records its ordinal. */
    onFocus?: () => void
  }
  onBlur?: () => void
  onFocus?: () => void
  /**
   * DOM node of the row container. The list runs this ref against the roved row
   * stop so real focus follows the rove (web).
   */
  rowRef?: Ref<ViewInstance>
  /** Roving tab stop of the row itself (0 = tabbable, -1 = roved past). */
  tabIndex: -1 | 0
}

// One subordinate roving stop of a multi-stop row: its flat bindings, the DOM
// ref the list runs against the roved stop, and native D-pad routing.
export interface ListFocusStopBindings extends ListFocusElementBindings {
  /** Native D-pad routing of this member stop (spread onto the control). */
  native?: ListFocusGate['native']
  onBlur?: () => void
  ref: Ref<ViewInstance>
}
