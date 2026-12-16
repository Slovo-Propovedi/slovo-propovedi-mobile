import { action, atom } from '@reatom/framework'
import {
  normalizeElementCount as toCount,
  clampElementIndex as toElementIndex,
} from './listFocusIndex'

// Keyboard focus state for one list instance, platform-neutral and side-effect
// free: it locates the roved element for web tab stops, a native D-pad highlight
// or a scroll-to-row effect. Lives as long as its mounted list; the runtime
// element count (`setElementCount`) keeps paging/layout flips from resetting the rove.
export const createListFocusModel = (initialElementCount: number) => {
  const elementCountAtom = atom(toCount(initialElementCount), 'listFocus.elementCountAtom')
  const enteredAtom = atom(false, 'listFocus.enteredAtom')
  const focusedIndexAtom = atom(-1, 'listFocus.focusedIndexAtom')
  // Whether the wrapper itself (not a row) owns native focus. The entry target
  // is focused while the list is closed, and a Back exit lands focus back on it;
  // the hint chip tells a focused-but-closed list from an inert one.
  const containerFocusedAtom = atom(false, 'listFocus.containerFocusedAtom')
  // Whether the list ever owned focus: leaving it hands focus back to the
  // container, while a fresh list must not steal the route's initial focus.
  const hasBeenEnteredAtom = atom(false, 'listFocus.hasBeenEnteredAtom')
  // Native D-pad entry asks the focus engine to land on one element. It stays
  // pending until that element reports native focus, then is dropped: a lingering
  // request would steal focus back whenever a row remounts in the virtualized list.
  const focusRequestAtom = atom<null | number>(null, 'listFocus.focusRequestAtom')
  // Native D-pad exit asks the wrapper to take focus back after the commit that
  // demotes the rows; it stays pending until the wrapper reports the focus gain.
  const containerFocusRequestAtom = atom(false, 'listFocus.containerFocusRequestAtom')

  const enter = action((ctx, startIndex = 0) => {
    // An empty list has no element to rove onto; keep the resting state valid.
    const elementCount = ctx.get(elementCountAtom)
    if (elementCount === 0) return
    const startElementIndex = toElementIndex(startIndex, elementCount)
    enteredAtom(ctx, true)
    hasBeenEnteredAtom(ctx, true)
    // Entry handed focus to the rows; a stale `true` must not outlive the hand-over.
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

  // Leaves the list without asking the container to take focus back (the host
  // unmounts the list, e.g. the inline queue closing, and its owner hands focus on).
  const dismiss = action(ctx => {
    enteredAtom(ctx, false)
    containerFocusedAtom(ctx, false)
    containerFocusRequestAtom(ctx, false)
    focusedIndexAtom(ctx, -1)
    focusRequestAtom(ctx, null)
  }, 'listFocus.dismiss')
  const setElementCount = action((ctx, elementCount: number) => {
    const nextCount = toCount(elementCount)
    if (ctx.get(elementCountAtom) === nextCount) return

    elementCountAtom(ctx, nextCount)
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

  // The native focus engine, not the model, moves focus on a D-pad platform: every
  // reports its own gain. Only an entered list tracks it — an unfocusable row
  // of a closed list can never legitimately become the roved element.
  const trackFocusedOrdinal = action((ctx, elementIndex: number) => {
    if (!ctx.get(enteredAtom)) return
    const elementCount = ctx.get(elementCountAtom)
    if (elementCount === 0) return
    // Native focus landed: whatever the entry request aimed at, it has served
    // its purpose and must not pull focus back when a row remounts.
    focusRequestAtom(ctx, null)
    focusedIndexAtom(ctx, toElementIndex(elementIndex, elementCount))
  }, 'listFocus.trackFocusedOrdinal')

  const move = (step: -1 | 1) =>
    action(ctx => {
      if (!ctx.get(enteredAtom)) return

      const elementCount = ctx.get(elementCountAtom)
      const nextIndex = ctx.get(focusedIndexAtom) + step
      if (nextIndex < 0 || nextIndex >= elementCount) return

      focusedIndexAtom(ctx, nextIndex)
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
    moveNext: move(1),
    movePrev: move(-1),
    setContainerFocused,
    setElementCount,
    trackFocusedOrdinal,
  }
}

export type ListFocusModel = ReturnType<typeof createListFocusModel>
