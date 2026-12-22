import { readDomRect } from '../dom/readDomRect'

interface VisualStop {
  node: unknown
}

/**
 * Sorts stops by their on-screen left edge (left to right), keeping the input
 * order for stops without a measurable rect or an equal left edge.
 * @param stops - Stops to order, each carrying its DOM node.
 * @returns A new array in visual left-to-right order.
 */
export const sortStopsByVisualLeft = <T extends VisualStop>(stops: T[]): T[] => {
  const indexed = stops.map((stop, index) => {
    const rect = readDomRect(stop.node)

    return { index, left: rect === null ? null : rect.left, stop }
  })

  return indexed
    .sort((a, b) => {
      if (a.left === null || b.left === null || a.left === b.left) return a.index - b.index

      return a.left - b.left
    })
    .map(entry => entry.stop)
}
