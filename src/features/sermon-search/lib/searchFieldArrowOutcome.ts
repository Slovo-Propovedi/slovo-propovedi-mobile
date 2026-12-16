export type CaretEdge = 'end' | 'start'

export type FieldArrowDirection = 'down' | 'right' | 'up'

export interface SearchSelectionSpan {
  end: number
  start: number
}

type FieldArrowOutcome = 'leave' | 'move-to-end' | 'move-to-start' | 'none'

/**
 * Whether the collapsed caret sits at the requested edge of the text. An empty
 * field is at both edges regardless of the reported selection.
 * @param selection - Last selection span reported by the input.
 * @param textLength - Current text length.
 * @param edge - Text edge to test.
 * @returns True when the caret is collapsed at that edge.
 */
export const isCaretAtEdge = (
  selection: SearchSelectionSpan | undefined,
  textLength: number,
  edge: CaretEdge,
): boolean => {
  if (textLength === 0) return true
  if (selection === undefined) return false
  if (selection.start !== selection.end) return false

  return selection.start === (edge === 'start' ? 0 : textLength)
}

/**
 * Resolves the field-local action of a D-pad arrow: Up/Down move the caret to
 * the start/end until it is already there (then leave the field); Right moves
 * the cursor natively and leaves only from the end of the text.
 * @param direction - Arrow direction.
 * @param selection - Last selection span reported by the input.
 * @param textLength - Current text length.
 * @returns Leave the field, place the caret at an edge, or leave it to native.
 */
export const resolveSearchFieldArrowOutcome = (
  direction: FieldArrowDirection,
  selection: SearchSelectionSpan | undefined,
  textLength: number,
): FieldArrowOutcome => {
  if (direction === 'right') return isCaretAtEdge(selection, textLength, 'end') ? 'leave' : 'none'

  const edge: CaretEdge = direction === 'up' ? 'start' : 'end'

  if (isCaretAtEdge(selection, textLength, edge)) return 'leave'

  return edge === 'start' ? 'move-to-start' : 'move-to-end'
}
