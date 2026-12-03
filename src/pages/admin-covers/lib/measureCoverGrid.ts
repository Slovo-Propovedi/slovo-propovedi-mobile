import { INDENTS } from 'shared/ui/theme'

const TARGET_TILE_SIZE = 120
const LIST_PADDING = INDENTS.medium * 2

/**
 * Geometry of the covers grid for a given width: column count and square tile
 * size. Always at least one column so the division never breaks.
 * @param width - Available list width.
 */
export const measureCoverGrid = (width: number) => {
  const numColumns = Math.max(
    1,
    Math.floor((width - LIST_PADDING + INDENTS.low) / (TARGET_TILE_SIZE + INDENTS.low)),
  )
  const tileSize = Math.floor((width - LIST_PADDING - INDENTS.low * (numColumns - 1)) / numColumns)

  return { numColumns, tileSize }
}
