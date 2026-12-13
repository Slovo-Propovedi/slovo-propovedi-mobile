import { action, atom } from '@reatom/framework'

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

// Keyboard focus state for one list instance. The model is platform-neutral and
// side-effect free: it only locates the roved element, so the same state can
// drive web tab stops, a TV highlight or a scroll-to-row effect.
export const createListFocusModel = (elementCount: number) => {
  const enteredAtom = atom(false, 'listFocus.enteredAtom')
  const focusedIndexAtom = atom(-1, 'listFocus.focusedIndexAtom')

  const enter = action(ctx => {
    // An empty list has no element to rove onto; keep the resting state valid.
    if (elementCount === 0) return
    enteredAtom(ctx, true)
    focusedIndexAtom(ctx, 0)
  }, 'listFocus.enter')

  const exit = action(ctx => {
    enteredAtom(ctx, false)
    focusedIndexAtom(ctx, -1)
  }, 'listFocus.exit')

  const move = (step: -1 | 1) =>
    action(ctx => {
      if (!ctx.get(enteredAtom)) return

      const nextIndex = ctx.get(focusedIndexAtom) + step
      if (nextIndex < 0 || nextIndex >= elementCount) return

      focusedIndexAtom(ctx, nextIndex)
    }, 'listFocus.move')

  return {
    enter,
    enteredAtom,
    exit,
    focusedIndexAtom,
    moveNext: move(1),
    movePrev: move(-1),
  }
}
