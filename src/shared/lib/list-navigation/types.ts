import { type Ref } from 'react'
import { type ViewInstance } from 'react-native'

// Opt-in keyboard/TV focus gate for a list row. `undefined` on a row means the
// list is not gated: the row keeps its platform default tab semantics.
export interface ListFocusGate {
  /** The row is the roved element: paint the focus highlight. */
  highlighted: boolean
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
