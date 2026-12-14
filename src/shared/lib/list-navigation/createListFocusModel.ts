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
// drive web tab stops, a native D-pad highlight or a scroll-to-row effect.
export const createListFocusModel = (elementCount: number) => {
  const enteredAtom = atom(false, 'listFocus.enteredAtom')
  const focusedIndexAtom = atom(-1, 'listFocus.focusedIndexAtom')
  // Whether the wrapper itself (not a row) owns native focus. The entry target
  // is focused while the list is closed, and a Back exit lands focus back on it;
  // the hint chip reads this to tell a focused-but-closed list from an inert one.
  const containerFocusedAtom = atom(false, 'listFocus.containerFocusedAtom')
  // Whether the list ever owned focus: leaving it hands focus back to the
  // container, while a fresh list must not steal the route's initial focus.
  const hasBeenEnteredAtom = atom(false, 'listFocus.hasBeenEnteredAtom')
  // Native D-pad entry asks the focus engine to land on one element. The request
  // stays pending until that element reports native focus, then it is dropped:
  // a lingering request would steal focus back every time the row remounts in
  // the virtualized list.
  const focusRequestAtom = atom<null | number>(null, 'listFocus.focusRequestAtom')
  // Native D-pad exit asks the wrapper to take focus back after the commit that
  // demotes the rows. The request stays pending until the wrapper reports the
  // focus gain, so a later re-render never re-requests focus on its own.
  const containerFocusRequestAtom = atom(false, 'listFocus.containerFocusRequestAtom')

  // Entry may be asked for any element (a mouse click focuses an arbitrary row):
  // clamp it into the list so the rove never rests outside the element space.
  const toElementIndex = (elementIndex: number): number => {
    if (!Number.isFinite(elementIndex)) return 0

    return Math.min(Math.max(Math.trunc(elementIndex), 0), elementCount - 1)
  }

  const enter = action((ctx, startIndex = 0) => {
    // An empty list has no element to rove onto; keep the resting state valid.
    if (elementCount === 0) return
    const startElementIndex = toElementIndex(startIndex)
    enteredAtom(ctx, true)
    hasBeenEnteredAtom(ctx, true)
    // Entry means the wrapper just handed focus to the rows; a stale `true`
    // must not outlive the hand-over if a native blur report is late.
    containerFocusedAtom(ctx, false)
    containerFocusRequestAtom(ctx, false)
    focusedIndexAtom(ctx, startElementIndex)
    focusRequestAtom(ctx, startElementIndex)
  }, 'listFocus.enter')

  const exit = action(ctx => {
    enteredAtom(ctx, false)
    // Native focus returns to the wrapper asynchronously; its own onFocus
    // report flips this back once focus actually lands there.
    containerFocusedAtom(ctx, false)
    containerFocusRequestAtom(ctx, true)
    focusedIndexAtom(ctx, -1)
    focusRequestAtom(ctx, null)
  }, 'listFocus.exit')

  const setContainerFocused = action((ctx, value: boolean) => {
    containerFocusedAtom(ctx, value)
    if (value) containerFocusRequestAtom(ctx, false)
  }, 'listFocus.setContainerFocused')

  // The native focus engine, not the model, moves focus on a D-pad platform: every
  // reports its own gain. Only an entered list tracks it — an unfocusable row
  // of a closed list can never legitimately become the roved element.
  const trackFocusedOrdinal = action((ctx, elementIndex: number) => {
    if (!ctx.get(enteredAtom)) return
    // Native focus landed: whatever the entry request aimed at, it has served
    // its purpose and must not pull focus back when a row remounts.
    focusRequestAtom(ctx, null)
    focusedIndexAtom(ctx, toElementIndex(elementIndex))
  }, 'listFocus.trackFocusedOrdinal')

  const move = (step: -1 | 1) =>
    action(ctx => {
      if (!ctx.get(enteredAtom)) return

      const nextIndex = ctx.get(focusedIndexAtom) + step
      if (nextIndex < 0 || nextIndex >= elementCount) return

      focusedIndexAtom(ctx, nextIndex)
    }, 'listFocus.move')

  return {
    containerFocusedAtom,
    containerFocusRequestAtom,
    elementCount,
    enter,
    enteredAtom,
    exit,
    focusedIndexAtom,
    focusRequestAtom,
    hasBeenEnteredAtom,
    moveNext: move(1),
    movePrev: move(-1),
    setContainerFocused,
    trackFocusedOrdinal,
  }
}

export type ListFocusModel = ReturnType<typeof createListFocusModel>
