import { useAtom } from '@reatom/npm-react'
import { isKeyboardFocusAtom } from './isKeyboardFocus'

/**
 * @returns Whether focus is currently driven by the keyboard (web input
 *   modality); native focus always comes from a D-pad or a keyboard.
 */
export const useIsKeyboardFocus = (): boolean => useAtom(isKeyboardFocusAtom)[0]
