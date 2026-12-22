import { action, atom } from '@reatom/framework'
import { isTVPlatform } from '../tv/isTVPlatform'

// Which input device last drove keyboard/D-pad navigation. `null` means
// ambiguous (before any input, or after a touch): hint chips fall back to the
// platform default, while web remains keyboard-driven by convention.
export type KeyboardInputSource = 'dpad' | 'keyboard'

// Whether a keyboard/D-pad navigation key has actually armed keyboard focus
// mode. Starts disarmed everywhere: a connected keyboard alone must not paint
// focus indicators until the user navigates with it. TV is treated as always
// armed by `useIsKeyboardFocus`, because a pointerless D-pad platform has no
// other input modality.
export const isKeyboardFocusAtom = atom(false, 'focusVisibility.isKeyboardFocusAtom')

// Active input modality source (`keyboard` on web/keydown, `dpad` on remote
// hardware events, `keyboard` on Android hardware-key keydown). Used by hint
// chips whose key name depends on the device the user is actually holding.
export const keyboardInputSourceAtom = atom<KeyboardInputSource | null>(
  null,
  'focusVisibility.keyboardInputSourceAtom',
)

export const armKeyboardFocus = action((ctx, source: KeyboardInputSource = 'keyboard') => {
  isKeyboardFocusAtom(ctx, true)
  keyboardInputSourceAtom(ctx, source)
}, 'focusVisibility.armKeyboardFocus')

export const disarmKeyboardFocus = action(ctx => {
  keyboardInputSourceAtom(ctx, null)
  // TV never disarms: its focus is always D-pad driven, and a stray touch
  // event (emulator, air-mouse) must not drop the rings.
  if (isTVPlatform()) return
  isKeyboardFocusAtom(ctx, false)
}, 'focusVisibility.disarmKeyboardFocus')
