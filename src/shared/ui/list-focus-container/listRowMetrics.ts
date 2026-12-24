import { INDENTS } from '../theme'

/**
 * Horizontal content inset of a full-bleed list row: the row box spans the
 * whole list width, while its content sits on the gutter plus the standard
 * 12dp row padding (the old inset row's margin and padding folded into one).
 * @param rowGutter - Horizontal gutter of the row (12 by default, 24 wide on search).
 */
export const getListRowContentInset = (rowGutter: number) => rowGutter + INDENTS.middle
