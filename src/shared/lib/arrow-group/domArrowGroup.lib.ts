import {
  type ArrowGroupKeyEvent,
  focusArrowGroupNode,
  matchesArrowGroupNode,
  stepArrowGroupNodes,
} from './arrowGroup.lib'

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
export const applyTabIndex = (node: unknown, value: -1 | 0): void => {
  if (!isRecord(node)) return
  if (readTabIndex(node) === value) return
  Reflect.set(node, 'tabIndex', value)
}

/**
 * Arms a DOM arrow group: the container is its single tab stop and every
 * queried member is skipped by native Tab until arrows enter the group.
 * @param container - Group container host.
 * @param nodes - Focusable member nodes in document order.
 */
export const armDomArrowGroupTabStops = (container: unknown, nodes: unknown[]): void => {
  applyTabIndex(container, 0)
  nodes.forEach(node => applyTabIndex(node, -1))
}

const consume = (event: ArrowGroupKeyEvent): true => {
  event.preventDefault()
  event.stopPropagation?.()

  return true
}

/**
 * Shift+Tab from a group member returns focus to the group container; plain
 * Tab is left to the page cycle/browser.
 * @param container - Group container host.
 * @param nodes - Focusable member nodes in document order.
 * @param event - Keyboard event to inspect.
 * @returns True when the event was consumed.
 */
export const handleGroupTab = (
  container: unknown,
  nodes: unknown[],
  event: ArrowGroupKeyEvent,
): boolean => {
  if (event.key !== 'Tab' || event.shiftKey !== true) return false
  const memberIndex = nodes.findIndex(node => matchesArrowGroupNode(node, event.target))
  if (memberIndex < 0) return false
  if (!focusArrowGroupNode(container)) return false

  return consume(event)
}

/**
 * Arrow navigation of a DOM group: an arrow on the focused container enters
 * its first member, otherwise the step moves focus across members with clamp.
 * @param container - Group container host.
 * @param nodes - Focusable member nodes in document order.
 * @param event - Keyboard event to consume.
 * @param step - Direction step (-1 / 1).
 * @returns True when the group handled the key.
 */
export const handleGroupArrow = (
  container: unknown,
  nodes: unknown[],
  event: ArrowGroupKeyEvent,
  step: number,
): boolean => {
  if (nodes.length === 0) return false
  const currentIndex = nodes.findIndex(node => matchesArrowGroupNode(node, event.target))
  if (currentIndex < 0) {
    if (!matchesArrowGroupNode(container, event.target)) return false
    if (!focusArrowGroupNode(nodes[0])) return false

    return consume(event)
  }
  stepArrowGroupNodes(nodes, currentIndex, step, event)

  return true
}
