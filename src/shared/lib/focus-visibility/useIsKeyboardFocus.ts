import { useAtom } from '@reatom/npm-react'
import { isTVPlatform } from '../tv/isTVPlatform'
import { isKeyboardFocusAtom } from './isKeyboardFocus'

/**
 * @returns Whether focus indicators may render right now: always on TV (a
 *   pointerless D-pad platform), otherwise only after keyboard navigation has
 *   been observed and before the next touch/pointer press disarms it.
 */
export const useIsKeyboardFocus = (): boolean => {
  const isKeyboardFocus = useAtom(isKeyboardFocusAtom)[0]

  return isTVPlatform() || isKeyboardFocus
}
