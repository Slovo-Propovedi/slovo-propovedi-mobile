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
