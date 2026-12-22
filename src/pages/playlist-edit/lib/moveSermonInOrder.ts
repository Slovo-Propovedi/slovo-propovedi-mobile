import { type SermonShape } from 'shared/model'

export interface MoveSermonResult {
  missing: boolean
  next: null | SermonShape[]
}

/**
 * Moves one sermon one position up or down in the ordered sermon list.
 * @param sermons - Current ordered sermons.
 * @param sermonId - Id of the sermon being dragged.
 * @param direction - One-step movement direction.
 * @returns The new array (or null at a boundary) and whether the id is missing.
 */
export const moveSermonInOrder = (
  sermons: SermonShape[],
  sermonId: string,
  direction: 'down' | 'up',
): MoveSermonResult => {
  const index = sermons.findIndex(sermon => sermon.id === sermonId)
  if (index < 0) return { missing: true, next: null }
  const targetIndex = direction === 'up' ? index - 1 : index + 1
  if (targetIndex < 0 || targetIndex >= sermons.length) return { missing: false, next: null }
  const next = [...sermons]
  const [moved] = next.splice(index, 1)
  if (moved === undefined) return { missing: false, next: null }
  next.splice(targetIndex, 0, moved)

  return { missing: false, next }
}
