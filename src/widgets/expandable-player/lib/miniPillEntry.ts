export const KEY_ACTION_UP = 1
const ENTER_EVENTS = new Set(['down', 'longDown'])
export const EXIT_EVENTS = new Set(['longUp', 'up'])

/**
 * Whether one remote key-up is the OK/select key, which always enters the pill
 * children (it never causes the focus landing and needs no release guard).
 * @param eventType - Remote key event type, e.g. `select` or `down`.
 */
export const isMiniPillSelectEvent = (eventType: string): boolean => eventType === 'select'

/**
 * Whether one remote key-up is a Down command that may enter the pill children.
 * The caller decides whether that release belongs to the landing press itself:
 * the fork emits directional events only on key-up (no key-down), so the key
 * that moved focus onto the host is recognised by focus order, not by time.
 * @param eventType - Remote key event type, e.g. `down`, `longDown` or `select`.
 */
export const isMiniPillEnterEvent = (eventType: string): boolean =>
  isMiniPillSelectEvent(eventType) || ENTER_EVENTS.has(eventType)
