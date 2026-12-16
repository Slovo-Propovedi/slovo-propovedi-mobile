import { action, atom } from '@reatom/framework'
import {
  normalizeElementCount as toCount,
  clampElementIndex as toElementIndex,
} from './listFocusIndex'

// Keyboard focus state for one list instance (web tab stops, native D-pad
// highlight, scroll-to-row effect); `setElementCount` keeps paging/layout flips
// from resetting the rove while the list mounts.
export const createListFocusModel = (initialElementCount: number) => {
  const elementCountAtom = atom(toCount(initialElementCount), 'listFocus.elementCountAtom')
  const enteredAtom = atom(false, 'listFocus.enteredAtom')
  const focusedIndexAtom = atom(-1, 'listFocus.focusedIndexAtom')
  // Whether the wrapper itself (not a row) owns native focus (entry / Back exit).
  const containerFocusedAtom = atom(false, 'listFocus.containerFocusedAtom')
  // Whether the list ever owned focus; a fresh list must not steal route focus.
  const hasBeenEnteredAtom = atom(false, 'listFocus.hasBeenEnteredAtom')
  // Native D-pad entry asks the focus engine to land on one element (one-shot).
  const focusRequestAtom = atom<null | number>(null, 'listFocus.focusRequestAtom')
  // Native D-pad exit asks the wrapper to take focus back after the demote commit.
  const containerFocusRequestAtom = atom(false, 'listFocus.containerFocusRequestAtom')
  // Last focused flat ordinal for re-entry; dismiss (sheet/player closes) clears it.
  const lastFocusedAtom = atom<null | number>(null, 'listFocus.lastFocusedAtom')

  const enter = action((ctx, startIndex?: number) => {
    // An empty list has no element to rove onto; keep the resting state valid.
    const elementCount = ctx.get(elementCountAtom)
    if (elementCount === 0) return
    const requested = startIndex ?? ctx.get(lastFocusedAtom) ?? 0
    const startElementIndex = toElementIndex(requested, elementCount)
    enteredAtom(ctx, true)
    hasBeenEnteredAtom(ctx, true)
    containerFocusedAtom(ctx, false)
    containerFocusRequestAtom(ctx, false)
    focusedIndexAtom(ctx, startElementIndex)
    lastFocusedAtom(ctx, startElementIndex)
    focusRequestAtom(ctx, startElementIndex)
  }, 'listFocus.enter')

  const exit = action(ctx => {
    enteredAtom(ctx, false)
    containerFocusedAtom(ctx, false)
    containerFocusRequestAtom(ctx, true)
    focusedIndexAtom(ctx, -1)
    focusRequestAtom(ctx, null)
  }, 'listFocus.exit')

  // Leaves without container restore (host unmounts) and drops last-focused memory.
  const dismiss = action(ctx => {
    enteredAtom(ctx, false)
    containerFocusedAtom(ctx, false)
    containerFocusRequestAtom(ctx, false)
    focusedIndexAtom(ctx, -1)
    lastFocusedAtom(ctx, null)
    focusRequestAtom(ctx, null)
  }, 'listFocus.dismiss')

  const setElementCount = action((ctx, elementCount: number) => {
    const nextCount = toCount(elementCount)
    if (ctx.get(elementCountAtom) === nextCount) return

    elementCountAtom(ctx, nextCount)
    const remembered = ctx.get(lastFocusedAtom)
    if (remembered !== null && (nextCount === 0 || remembered >= nextCount))
      lastFocusedAtom(ctx, nextCount === 0 ? null : toElementIndex(remembered, nextCount))
    if (!ctx.get(enteredAtom)) return

    if (nextCount === 0) {
      exit(ctx)
      return
    }

    const focusedIndex = ctx.get(focusedIndexAtom)
    if (focusedIndex >= nextCount) focusedIndexAtom(ctx, toElementIndex(focusedIndex, nextCount))
    const focusRequest = ctx.get(focusRequestAtom)
    if (focusRequest !== null && focusRequest >= nextCount)
      focusRequestAtom(ctx, toElementIndex(focusRequest, nextCount))
  }, 'listFocus.setElementCount')

  const setContainerFocused = action((ctx, value: boolean) => {
    containerFocusedAtom(ctx, value)
    if (value) containerFocusRequestAtom(ctx, false)
  }, 'listFocus.setContainerFocused')

  // The native focus engine, not the model, moves focus on a D-pad platform:
  // every stop reports its gain. Only an entered list tracks it.
  const trackFocusedOrdinal = action((ctx, elementIndex: number) => {
    if (!ctx.get(enteredAtom)) return
    const elementCount = ctx.get(elementCountAtom)
    if (elementCount === 0) return
    // Native focus landed: the entry request has served its purpose and must
    // not pull focus back when a row remounts.
    focusRequestAtom(ctx, null)
    const clamped = toElementIndex(elementIndex, elementCount)
    focusedIndexAtom(ctx, clamped)
    lastFocusedAtom(ctx, clamped)
  }, 'listFocus.trackFocusedOrdinal')

  const move = (step: -1 | 1) =>
    action(ctx => {
      if (!ctx.get(enteredAtom)) return
      const elementCount = ctx.get(elementCountAtom)
      const nextIndex = ctx.get(focusedIndexAtom) + step
      if (nextIndex < 0 || nextIndex >= elementCount) return
      focusedIndexAtom(ctx, nextIndex)
      lastFocusedAtom(ctx, nextIndex)
    }, 'listFocus.move')

  return {
    containerFocusedAtom,
    containerFocusRequestAtom,
    dismiss,
    elementCountAtom,
    enter,
    enteredAtom,
    exit,
    focusedIndexAtom,
    focusRequestAtom,
    hasBeenEnteredAtom,
    lastFocusedAtom,
    moveNext: move(1),
    movePrev: move(-1),
    setContainerFocused,
    setElementCount,
    trackFocusedOrdinal,
  }
}

export type ListFocusModel = ReturnType<typeof createListFocusModel>
