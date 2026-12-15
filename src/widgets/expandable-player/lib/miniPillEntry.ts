export const KEY_ACTION_UP = 1
const ENTER_EVENTS = new Set(['down', 'longDown'])
export const EXIT_EVENTS = new Set(['longUp', 'up'])
// The short Down tap that moves focus from the content onto the pill releases
// its key-up AFTER the host gained focus. Give the landing a beat before that
// same key-up can be read as the «enter the children» command.
export const MINI_PILL_LANDING_GUARD_MS = 200

/**
 * Whether one remote key-up may enter the pill children right now.
 * @param eventType - Remote key event type, e.g. `select` or `down`.
 * @param focusedAtMs - Timestamp when native focus landed on the pill host.
 * @param nowMs - Current timestamp of the key-up event.
 */
export const isMiniPillEnterEvent = (
  eventType: string,
  focusedAtMs: number,
  nowMs: number,
): boolean => {
  if (eventType === 'select') return true
  if (!ENTER_EVENTS.has(eventType)) return false

  return nowMs - focusedAtMs >= MINI_PILL_LANDING_GUARD_MS
}
