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

  // Entry may be asked for any element (a mouse click focuses an arbitrary row):
  // clamp it into the list so the rove never rests outside the element space.
  const toElementIndex = (elementIndex: number): number => {
    if (!Number.isFinite(elementIndex)) return 0

    return Math.min(Math.max(Math.trunc(elementIndex), 0), elementCount - 1)
  }

  const enter = action((ctx, startIndex = 0) => {
    // An empty list has no element to rove onto; keep the resting state valid.
    if (elementCount === 0) return
    enteredAtom(ctx, true)
    focusedIndexAtom(ctx, toElementIndex(startIndex))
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
