// Opt-in keyboard/TV focus gate for a list row. `undefined` on a row means the
// list is not gated: the row keeps its platform default tab semantics.
export interface ListFocusGate {
  /** The row is the roved element: paint the focus highlight. */
  highlighted: boolean
  /**
   * Roving tab stop of the row's ⋯ menu trigger. The menu is a separate stop in
   * the interleaved row → menu → next row sequence, so a gated row passes its
   * menu's own stop; without one the menu shares the row's stop.
   */
  menuTabIndex?: -1 | 0
  onBlur?: () => void
  onFocus?: () => void
  /** Roving tab stop of the row itself (0 = tabbable, -1 = roved past). */
  tabIndex: -1 | 0
}
