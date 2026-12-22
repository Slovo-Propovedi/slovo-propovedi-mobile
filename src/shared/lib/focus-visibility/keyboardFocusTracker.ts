import { Platform } from 'react-native'
import { ctx } from '../reatom-ctx'
import { armKeyboardFocus, disarmKeyboardFocus } from './isKeyboardFocus'

const KEY_DOWN_EVENT = 'keydown'
const POINTER_DOWN_EVENT = 'pointerdown'
const CLICK_EVENT = 'click'

// One window-level listener set for the whole app: modality is global, so every
// consumer mounts and unmounts through the same pair of counters. The listeners
// are passive — they only observe, never prevent the default focus behavior.
let trackingConsumers = 0
let attachedWindow: null | Window = null

// Any keyboard activity arms the modality (Tab, arrows, typing); any pointer
// press or click disarms it before the browser moves focus, so a click or tap
// never paints a ring while a keyboard acquisition always does.
const handleKeyDown = () => armKeyboardFocus(ctx, 'keyboard')

const handlePointerDown = () => disarmKeyboardFocus(ctx)

// A keyboard activation of a button still dispatches a synthetic click, but
// browsers mark it `detail === 0`; it is keyboard arrival, not pointer input.
const handleClick = (event?: { detail?: number }) => {
  if (event?.detail === 0) return
  disarmKeyboardFocus(ctx)
}

const attachListeners = () => {
  // SSR: the hook effect never runs on the server, but the module must stay
  // inert if it is evaluated before a window exists.
  if (typeof window === 'undefined' || attachedWindow === window) return
  detachListeners()
  attachedWindow = window
  // Capture phase: react-native-web's TextInput and the tab-cycle boundary call
  // stopPropagation on keydown, which would swallow a bubble-phase listener and
  // delay arming until the next Tab from a plain control.
  window.addEventListener(KEY_DOWN_EVENT, handleKeyDown, { capture: true, passive: true })
  window.addEventListener(POINTER_DOWN_EVENT, handlePointerDown, { passive: true })
  window.addEventListener(CLICK_EVENT, handleClick, { passive: true })
}

const detachListeners = () => {
  if (!attachedWindow) return
  attachedWindow.removeEventListener(KEY_DOWN_EVENT, handleKeyDown, { capture: true })
  attachedWindow.removeEventListener(POINTER_DOWN_EVENT, handlePointerDown)
  attachedWindow.removeEventListener(CLICK_EVENT, handleClick)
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
