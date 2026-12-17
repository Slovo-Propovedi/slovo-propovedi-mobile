import { Platform } from 'react-native'

// A coarse primary pointer means phones/tablets: on-screen keyboards can emit
// navigation-ish keys, so those devices arm the modality only via Tab.
const COARSE_POINTER_QUERY = '(pointer: coarse)'

const WEB_NAVIGATION_KEYS = new Set([
  ' ',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'End',
  'Enter',
  'Escape',
  'Home',
  'PageDown',
  'PageUp',
  'Spacebar',
  'Tab',
])

const HARDWARE_NAVIGATION_EVENTS = new Set([
  'down',
  'left',
  'longSelect',
  'menu',
  'right',
  'select',
  'up',
])

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

/**
 * Whether a web keydown event names a key our keyboard navigation uses. Only
 * navigation keys arm the modality: typing in a search field or pressing a
 * shortcut must not paint focus rings.
 * @param event - Web keydown event (or its partial test double).
 * @returns True for Tab, arrows, Enter, space and paging navigation keys.
 */
export const isWebNavigationKey = (event: unknown): boolean => {
  if (!isRecord(event)) return false

  const key = event.key

  return typeof key === 'string' && WEB_NAVIGATION_KEYS.has(key)
}

/**
 * Whether a web keydown event is the Tab key. On touch devices Tab is the
 * only arming key: on-screen keyboards can emit arrows/Enter on their own.
 * @param event - Web keydown event (or its partial test double).
 * @returns True when the event names the Tab key.
 */
export const isTabKey = (event: unknown): boolean => {
  if (!isRecord(event)) return false

  return event.key === 'Tab'
}

/**
 * Whether the app runs on a touch-capable web device. Coarse pointer covers
 * phones/tablets whose primary input is touch; `maxTouchPoints` catches touch
 * laptops and tablets that report a fine primary pointer. Guarded so native
 * runtimes (where a `matchMedia` polyfill may exist) and SSR stay inert.
 * @returns True only on web with a coarse pointer or touch points.
 */
export const isTouchWebDevice = (): boolean => {
  if (Platform.OS !== 'web') return false

  const matchesCoarsePointer =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia(COARSE_POINTER_QUERY).matches
  const hasTouchPoints = typeof navigator !== 'undefined' && (navigator.maxTouchPoints ?? 0) > 0

  return matchesCoarsePointer || hasTouchPoints
}

/**
 * Whether an `onHWKeyEvent` payload (the app-wide Android hardware key
 * emitter) is a navigation event. The native layer maps hardware arrows,
 * Enter/DPAD_CENTER, long-press select and MENU to these event types.
 * @param event - Native hardware key event payload.
 * @returns True when the event is one of the keyboard/D-pad navigation keys.
 */
export const isHardwareNavigationEvent = (event: unknown): boolean => {
  if (!isRecord(event)) return false

  const eventType = event.eventType

  return typeof eventType === 'string' && HARDWARE_NAVIGATION_EVENTS.has(eventType)
}
