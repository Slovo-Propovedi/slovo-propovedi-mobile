import { action, type AtomMut } from '@reatom/framework'

/**
 * Creates the roving move actions of one list focus model.
 * @param atoms - Entered flag, element count, focused and last-focused atoms.
 * @param atoms.elementCountAtom - Current flat element count.
 * @param atoms.enteredAtom - Whether the list is entered.
 * @param atoms.focusedIndexAtom - Current roved flat ordinal.
 * @param atoms.lastFocusedAtom - Remembered last-focused ordinal.
 * @returns Clamping and wrapping next/previous actions.
 */
export const createListFocusMoveActions = ({
  elementCountAtom,
  enteredAtom,
  focusedIndexAtom,
  lastFocusedAtom,
}: {
  elementCountAtom: AtomMut<number>
  enteredAtom: AtomMut<boolean>
  focusedIndexAtom: AtomMut<number>
  lastFocusedAtom: AtomMut<null | number>
}) => {
  const move = (step: -1 | 1, wrap = false) =>
    action(ctx => {
      if (!ctx.get(enteredAtom)) return
      const elementCount = ctx.get(elementCountAtom)
      if (elementCount === 0) return
      const rawIndex = ctx.get(focusedIndexAtom) + step
      const nextIndex = wrap ? ((rawIndex % elementCount) + elementCount) % elementCount : rawIndex
      if (nextIndex < 0 || nextIndex >= elementCount) return
      focusedIndexAtom(ctx, nextIndex)
      lastFocusedAtom(ctx, nextIndex)
    }, 'listFocus.move')

  return {
    moveNext: move(1),
    moveNextWrapping: move(1, true),
    movePrev: move(-1),
    movePrevWrapping: move(-1, true),
  }
}
