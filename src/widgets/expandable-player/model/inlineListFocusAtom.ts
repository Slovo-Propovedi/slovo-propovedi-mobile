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

/** Leaves the inline queue's list focus; a no-op when no queue is mounted. */
export const exitInlineListFocus = action(ctx => {
  ctx.get(inlineListFocusAtom)?.exit(ctx)
}, 'exitInlineListFocus')
