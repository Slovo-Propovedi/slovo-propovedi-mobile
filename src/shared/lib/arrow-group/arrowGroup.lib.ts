export interface ArrowGroupKeyEvent {
  altKey?: boolean
  ctrlKey?: boolean
  key: string
  metaKey?: boolean
  preventDefault: () => void
  shiftKey?: boolean
  stopPropagation?: () => void
  target?: unknown
}

export type ArrowGroupOrientation = 'horizontal' | 'vertical'

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

/**
 * Parses a raw react-native-web KeyboardEvent at the boundary.
 * @param event - Candidate keyboard event.
 * @returns True when the event carries the fields arrow-group navigation owns.
 */
export const isArrowGroupKeyEvent = (event: unknown): event is ArrowGroupKeyEvent => {
  if (!isRecord(event)) return false
  if (!('key' in event) || !('preventDefault' in event)) return false

  return typeof event.key === 'string' && typeof event.preventDefault === 'function'
}

/**
 * Maps an arrow key to its step on the given axis.
 * @param key - DOM key value.
 * @param orientation - Group axis.
 * @returns -1 / 1, or null when the key does not belong to the axis.
 */
export const getArrowStep = (key: string, orientation: ArrowGroupOrientation): null | number => {
  if (orientation === 'vertical') {
    if (key === 'ArrowUp') return -1
    if (key === 'ArrowDown') return 1

    return null
  }

  if (key === 'ArrowLeft') return -1
  if (key === 'ArrowRight') return 1

  return null
}

/**
 * Whether a key event carries a modifier that turns an arrow into another command.
 * @param event - Parsed keyboard event.
 * @returns True for Alt/Ctrl/Meta-modified keys.
 */
export const isModifiedArrowKey = (event: ArrowGroupKeyEvent): boolean =>
  event.altKey === true || event.ctrlKey === true || event.metaKey === true

/**
 * Focuses a DOM-like node when it exposes a callable focus method.
 * @param node - Registered member node.
 * @returns True when focus was requested.
 */
export const focusArrowGroupNode = (node: unknown): boolean => {
  if (typeof node !== 'object' || node === null || !('focus' in node)) return false
  const focus = Reflect.get(node, 'focus')
  if (typeof focus !== 'function') return false
  focus.call(node)

  return true
}

/**
 * Matches an event target to a registered node, accepting a descendant target.
 * @param node - Registered member node.
 * @param target - Keyboard event target.
 * @returns True when the event originated from the node or inside it.
 */
export const matchesArrowGroupNode = (node: unknown, target: unknown): boolean => {
  if (node === target) return true
  if (typeof node !== 'object' || node === null || !('contains' in node)) return false
  const contains = Reflect.get(node, 'contains')
  if (typeof contains !== 'function') return false

  return contains.call(node, target) === true
}

/**
 * Steps focus inside an ordered member list, wrapping at both ends (the last
 * member steps to the first and the first to the last; a missing wrapped
 * target stays on the current member). Owned arrow keys prevent page scroll
 * and window shortcuts even at a boundary.
 * @param nodes - Ordered member nodes.
 * @param currentIndex - Index of the focused member.
 * @param step - Direction step (-1 / 1).
 * @param event - Keyboard event to consume.
 * @returns True when the event belonged to the group.
 */
export const stepArrowGroupNodes = (
  nodes: unknown[],
  currentIndex: number,
  step: number,
  event: ArrowGroupKeyEvent,
): boolean => {
  if (currentIndex < 0 || currentIndex >= nodes.length) return false
  if (nodes.length > 1) {
    const nextIndex = (currentIndex + step + nodes.length) % nodes.length
    if (nextIndex !== currentIndex && nodes[nextIndex] != null)
      focusArrowGroupNode(nodes[nextIndex])
  }
  consumeArrowGroupKeyEvent(event)

  return true
}

/**
 * Consumes an arrow-group keyboard event: prevents the default action and
 * stops propagation so the page neither scrolls nor handles the key twice.
 * @param event - Arrow-group keyboard event.
 * @returns Always true (the event was owned).
 */
export const consumeArrowGroupKeyEvent = (event: ArrowGroupKeyEvent): true => {
  event.preventDefault()
  event.stopPropagation?.()

  return true
}
