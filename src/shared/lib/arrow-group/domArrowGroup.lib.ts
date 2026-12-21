import {
  type ArrowGroupKeyEvent,
  consumeArrowGroupKeyEvent,
  focusArrowGroupNode,
  matchesArrowGroupNode,
  stepArrowGroupNodes,
} from './arrowGroup.lib'
import {
  type DomArrowGroupState,
  rememberDomArrowGroupEntry,
  resolveDomArrowGroupEntryIndex,
} from './domArrowGroupMemory.lib'

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

const readTabIndex = (node: unknown): null | number => {
  if (!isRecord(node)) return null
  const tabIndex = Reflect.get(node, 'tabIndex')

  return typeof tabIndex === 'number' ? tabIndex : null
}

/**
 * Sets a DOM-like node's tab stop value, skipping redundant writes that would
 * otherwise retrigger the MutationObserver.
 * @param node - DOM element or test double.
 * @param value - 0 for a tab stop, -1 to skip in the tab order.
 */
const applyTabIndex = (node: unknown, value: -1 | 0): void => {
  if (!isRecord(node)) return
  if (readTabIndex(node) === value) return
  Reflect.set(node, 'tabIndex', value)
}

/**
 * Arms a DOM arrow group: the container is its single tab stop, every queried
 * member is skipped by native Tab until the container's Tab enters the group,
 * and the remembered member carries the entry marker for backward page wraps.
 * @param container - Group container host.
 * @param nodes - Focusable member nodes in document order.
 * @param state - Per-group roving memory.
 */
export const armDomArrowGroupTabStops = (
  container: unknown,
  nodes: unknown[],
  state: DomArrowGroupState,
): void => {
  applyTabIndex(container, 0)
  nodes.forEach(node => applyTabIndex(node, -1))
  rememberDomArrowGroupEntry(nodes, state, state.rememberedIndex)
}

/**
 * Tab roving entry of a DOM group: Tab on the focused container enters its
 * remembered (else first) member; Shift+Tab from a member returns to the
 * container; plain Tab from a member is left to the page cycle so it exits
 * past the whole group. An optional backward exit lets the container's own
 * Shift+Tab leave the group entirely (the mini pill returns into the region).
 * @param container - Group container host.
 * @param nodes - Focusable member nodes in document order.
 * @param event - Keyboard event to inspect.
 * @param state - Per-group roving memory.
 * @param onShiftTabFromContainer - Optional backward exit when Shift+Tab hits the container itself.
 * @returns True when the event was consumed.
 */
export const handleGroupTab = (
  container: unknown,
  nodes: unknown[],
  event: ArrowGroupKeyEvent,
  state: DomArrowGroupState,
  onShiftTabFromContainer?: () => boolean,
): boolean => {
  if (event.key !== 'Tab') return false
  const memberIndex = nodes.findIndex(node => matchesArrowGroupNode(node, event.target))
  if (memberIndex >= 0) {
    if (event.shiftKey !== true) return false
    rememberDomArrowGroupEntry(nodes, state, memberIndex)
    if (!focusArrowGroupNode(container)) return false

    return consumeArrowGroupKeyEvent(event)
  }
  if (!matchesArrowGroupNode(container, event.target)) return false
  if (event.shiftKey === true) {
    if (onShiftTabFromContainer === undefined) return false
    if (!onShiftTabFromContainer()) return false

    return consumeArrowGroupKeyEvent(event)
  }
  const entryIndex = resolveDomArrowGroupEntryIndex(nodes, state.rememberedIndex)
  if (entryIndex < 0 || !focusArrowGroupNode(nodes[entryIndex])) return false
  rememberDomArrowGroupEntry(nodes, state, entryIndex)

  return consumeArrowGroupKeyEvent(event)
}

/**
 * Arrow navigation of a DOM group: an arrow on the focused container enters
 * its first member, otherwise the step moves focus across members with clamp.
 * The moved-to member becomes the group's remembered Tab entry.
 * @param container - Group container host.
 * @param nodes - Focusable member nodes in document order.
 * @param event - Keyboard event to consume.
 * @param step - Direction step (-1 / 1).
 * @param state - Per-group roving memory.
 * @returns True when the group handled the key.
 */
export const handleGroupArrow = (
  container: unknown,
  nodes: unknown[],
  event: ArrowGroupKeyEvent,
  step: number,
  state: DomArrowGroupState,
): boolean => {
  // A single-member group has no rove: arrows stay a no-op (unconsumed).
  if (nodes.length < 2) return false
  const currentIndex = nodes.findIndex(node => matchesArrowGroupNode(node, event.target))
  if (currentIndex < 0) {
    if (!matchesArrowGroupNode(container, event.target)) return false
    if (!focusArrowGroupNode(nodes[0])) return false
    rememberDomArrowGroupEntry(nodes, state, 0)

    return consumeArrowGroupKeyEvent(event)
  }
  const nextIndex = Math.min(Math.max(currentIndex + step, 0), nodes.length - 1)
  stepArrowGroupNodes(nodes, currentIndex, step, event)
  rememberDomArrowGroupEntry(nodes, state, nextIndex)

  return true
}
