import { action, atom } from '@reatom/framework'
import { type ListFocusModel } from 'shared/lib/list-navigation'

// Focus model of the inline queue while its list surface is mounted. The player
// back cascade reads it as one layer: leaving the list focus comes before the
// playlist view returns to the cover.
export const inlineListFocusAtom = atom<ListFocusModel | null>(null, 'inlineListFocusAtom')

// Whether the mounted queue owns list focus. The cascades decide when that is
// their layer (the native TV gate only); the model itself stays platform-neutral.
export const inlineListFocusEnteredAtom = atom(ctx => {
  const model = ctx.spy(inlineListFocusAtom)

  return model !== null && ctx.spy(model.enteredAtom)
}, 'inlineListFocusEnteredAtom')

// Whether a queue row stop (not its ⋯ trigger) is highlighted: row stops are
// the even flat ordinals of the roving model. A closed or unentered queue has
// no highlighted row, so the expanded-player MENU fallback stays available.
export const inlineListRowHighlightedAtom = atom(ctx => {
  const model = ctx.spy(inlineListFocusAtom)

  if (model === null) return false
  if (!ctx.spy(model.enteredAtom)) return false

  const focusedIndex = ctx.spy(model.focusedIndexAtom)

  return focusedIndex >= 0 && focusedIndex % 2 === 0
}, 'inlineListRowHighlightedAtom')

/** Leaves the inline queue's list focus; a no-op when no queue is mounted. */
export const exitInlineListFocus = action(ctx => {
  ctx.get(inlineListFocusAtom)?.exit(ctx)
}, 'exitInlineListFocus')
