import { Platform } from 'react-native'
import { isTouchWebDevice } from '../focus-visibility/isTouchWebDevice'
import { isTVPlatform } from './isTVPlatform'

/**
 * Whether the current platform has no touch-primary input: desktop web with a
 * mouse/keyboard and TV. Touch phones/tablets (native or web) keep their
 * touch-first behavior.
 * @returns True on TV or non-touch web.
 */
export const isNonTouchPlatform = (): boolean =>
  isTVPlatform() || (Platform.OS === 'web' && !isTouchWebDevice())
