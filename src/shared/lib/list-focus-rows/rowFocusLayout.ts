// Row geometry of one flat roving ribbon. Uniform lists derive every row from
// `elementsPerRow`; heterogeneous ribbons (e.g. search suggestions followed by
// multi-stop result rows) supply an explicit per-row stop count.
export interface RowFocusLayout {
  /** Index of the row that owns a flat element ordinal (-1 when none). */
  getRowIndex: (elementIndex: number) => number
  /** Flat ordinal where the row's first stop starts. */
  getRowStart: (rowIndex: number) => number
  /** Number of roving stops the row contributes to the ribbon. */
  getRowStops: (rowIndex: number) => number
}

/**
 * Builds the flat-ribbon row geometry for a list.
 * @param params - Uniform stops per row, or an explicit per-row stop count list.
 * @param params.elementsPerRow - Uniform stops per row (used when `rowStops` is absent).
 * @param params.rowStops - Optional explicit stop count per row.
 * @returns Geometry helpers shared by gates, roving and scrolling.
 */
export const createRowFocusLayout = ({
  elementsPerRow,
  rowStops,
}: {
  elementsPerRow: number
  rowStops?: readonly number[]
}): RowFocusLayout => {
  if (rowStops === undefined)
    return {
      getRowIndex: elementIndex =>
        elementIndex < 0 ? -1 : Math.floor(elementIndex / elementsPerRow),
      getRowStart: rowIndex => rowIndex * elementsPerRow,
      getRowStops: () => elementsPerRow,
    }

  const offsets: number[] = []
  let total = 0

  for (const stops of rowStops) {
    offsets.push(total)
    total += stops
  }

  return {
    getRowIndex: elementIndex => {
      if (elementIndex < 0 || offsets.length === 0) return -1

      let low = 0
      let high = offsets.length - 1
      while (low < high) {
        const middle = Math.ceil((low + high) / 2)
        if (offsets[middle] <= elementIndex) low = middle
        else high = middle - 1
      }

      return low
    },
    getRowStart: rowIndex => offsets[rowIndex] ?? total,
    getRowStops: rowIndex => rowStops[rowIndex] ?? 0,
  }
}
