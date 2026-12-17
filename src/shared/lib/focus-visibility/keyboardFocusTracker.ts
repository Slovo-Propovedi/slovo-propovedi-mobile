import { Platform } from 'react-native'
import { ctx } from '../reatom-ctx'
import { isTabKey, isTouchWebDevice, isWebNavigationKey } from './focusModality'
import { armKeyboardFocus, disarmKeyboardFocus } from './isKeyboardFocus'

const KEY_DOWN_EVENT = 'keydown'
const POINTER_DOWN_EVENT = 'pointerdown'

// One window-level listener set for the whole app: modality is global, so every
// consumer mounts and unmounts through the same pair of counters. The listeners
// are passive — they only observe, never prevent the default focus behavior.
let trackingConsumers = 0
let attachedWindow: null | Window = null

// Touch web devices arm only on Tab (on-screen keyboards can emit other
// navigation keys by themselves); desktop web arms on any navigation key.
const isArmingKey = (event: unknown): boolean =>
  isTouchWebDevice() ? isTabKey(event) : isWebNavigationKey(event)

const handleKeyDown = (event: unknown) => {
  if (!isArmingKey(event)) return
  armKeyboardFocus(ctx)
}

const handlePointerDown = () => disarmKeyboardFocus(ctx)

const attachListeners = () => {
  // SSR: the hook effect never runs on the server, but the module must stay
  // inert if it is evaluated before a window exists.
  if (typeof window === 'undefined' || attachedWindow === window) return
  detachListeners()
  attachedWindow = window
  window.addEventListener(KEY_DOWN_EVENT, handleKeyDown, { passive: true })
  window.addEventListener(POINTER_DOWN_EVENT, handlePointerDown, { passive: true })
}

const detachListeners = () => {
  if (!attachedWindow) return
  attachedWindow.removeEventListener(KEY_DOWN_EVENT, handleKeyDown)
  attachedWindow.removeEventListener(POINTER_DOWN_EVENT, handlePointerDown)
  attachedWindow = null
}

export const ensureKeyboardFocusTracking = (): void => {
  if (Platform.OS !== 'web') return
  trackingConsumers += 1
  if (trackingConsumers > 1) return
  attachListeners()
}

export const releaseKeyboardFocusTracking = (): void => {
  if (trackingConsumers === 0) return
  trackingConsumers -= 1
  if (trackingConsumers > 0) return
  detachListeners()
}
