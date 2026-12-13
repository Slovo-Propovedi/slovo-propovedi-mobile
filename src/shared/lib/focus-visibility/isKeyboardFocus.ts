import { action, atom } from '@reatom/framework'

// Which input modality drives focus right now. Keyboard is the default: a
// pointer event always precedes the focus it causes, so the first click flips
// this before the resulting focus lands.
export const isKeyboardFocusAtom = atom(true, 'focusVisibility.isKeyboardFocusAtom')

export const setKeyboardFocus = action((ctx, isKeyboardFocus: boolean) => {
  isKeyboardFocusAtom(ctx, isKeyboardFocus)
}, 'focusVisibility.setKeyboardFocus')
