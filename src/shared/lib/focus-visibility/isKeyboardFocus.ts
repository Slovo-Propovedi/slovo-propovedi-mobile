import { action, atom } from '@reatom/framework'
import { isTVPlatform } from '../tv/isTVPlatform'

// Whether a keyboard/D-pad navigation key has actually armed keyboard focus
// mode. Starts disarmed everywhere: a connected keyboard alone must not paint
// focus indicators until the user navigates with it. TV is treated as always
// armed by `useIsKeyboardFocus`, because a pointerless D-pad platform has no
// other input modality.
export const isKeyboardFocusAtom = atom(false, 'focusVisibility.isKeyboardFocusAtom')

export const armKeyboardFocus = action(ctx => {
  isKeyboardFocusAtom(ctx, true)
}, 'focusVisibility.armKeyboardFocus')

export const disarmKeyboardFocus = action(ctx => {
  // TV never disarms: its focus is always D-pad driven, and a stray touch
  // event (emulator, air-mouse) must not drop the rings.
  if (isTVPlatform()) return
  isKeyboardFocusAtom(ctx, false)
}, 'focusVisibility.disarmKeyboardFocus')
