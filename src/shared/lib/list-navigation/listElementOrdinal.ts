// A row owns two roving elements: the row itself and its ⋯ menu button. The
// model tracks a flat ordinal over this interleaved sequence, so ArrowDown
// walks row → its menu → next row → its menu → …
const ELEMENTS_PER_ROW = 2

/**
 * @param rowIndex - Zero-based row position in the list.
 * @returns The row element's flat ordinal.
 */
export const getRowElementIndex = (rowIndex: number): number => rowIndex * ELEMENTS_PER_ROW

/**
 * @param rowIndex - Zero-based row position in the list.
 * @returns The row menu trigger's flat ordinal.
 */
export const getMenuElementIndex = (rowIndex: number): number => rowIndex * ELEMENTS_PER_ROW + 1
