import { Platform } from 'react-native'
import { isTouchWebDevice, useTouchWebDevice } from '../focus-visibility/isTouchWebDevice'
import { isTVPlatform } from './isTVPlatform'

const hasNonTouchInput = (isTouchWebDeviceValue: boolean): boolean =>
  isTVPlatform() || (Platform.OS === 'web' && !isTouchWebDeviceValue)

/**
 * Whether the current platform has no touch-primary input: desktop web with a
 * mouse/keyboard and TV. Touch phones/tablets (native or web) keep their
 * touch-first behavior.
 * @returns True on TV or non-touch web.
 */
export const isNonTouchPlatform = (): boolean => hasNonTouchInput(isTouchWebDevice())

/**
 * Reactive variant of `isNonTouchPlatform` for components and hooks: follows
 * pointer/hover media changes so platform-gated UI updates without a reload.
 * @returns True on TV or non-touch web.
 */
export const useNonTouchPlatform = (): boolean => hasNonTouchInput(useTouchWebDevice())
