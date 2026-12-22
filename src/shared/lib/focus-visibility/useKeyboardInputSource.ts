import { useAtom } from '@reatom/npm-react'
import { type KeyboardInputSource, keyboardInputSourceAtom } from './isKeyboardFocus'

/**
 * Current keyboard/D-pad input source tracked by the focus modality layer.
 * `null` is ambiguous (no key pressed yet or after a touch).
 * @returns The last keyboard/D-pad source, or null.
 */
export const useKeyboardInputSource = (): KeyboardInputSource | null =>
  useAtom(keyboardInputSourceAtom)[0]
