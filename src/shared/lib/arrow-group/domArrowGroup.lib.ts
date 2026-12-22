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
import { applyRovingMemberTabStops } from './domArrowGroupTabStops'

const handleMemberTab = (
  container: unknown,
  nodes: unknown[],
  memberIndex: number,
  event: ArrowGroupKeyEvent,
  state: DomArrowGroupState,
  onShiftTabFromContainer?: () => boolean,
): boolean => {
  if (event.shiftKey !== true) return false
  rememberDomArrowGroupEntry(nodes, state, memberIndex)
  if (!state.containerTabStop) {
    if (onShiftTabFromContainer === undefined) return false
    if (!onShiftTabFromContainer()) return false

    return consumeArrowGroupKeyEvent(event)
  }
  if (!focusArrowGroupNode(container)) return false

  return consumeArrowGroupKeyEvent(event)
}

/**
 * Tab roving entry of a DOM group: Tab on the focused container enters its
 * remembered (else first) member; Shift+Tab from a member returns to the
 * container (touch mode) or asks the group's backward exit (roving-member
 * mode); plain Tab from a member is left to the page cycle so it exits past
 * the whole group. An optional backward exit lets the container's own
 * Shift+Tab leave the group entirely (the mini pill returns into the region).
 * @param container - Group container host.
 * @param nodes - Focusable member nodes in document order.
 * @param event - Keyboard event to inspect.
 * @param state - Per-group roving memory.
 * @param onShiftTabFromContainer - Optional backward exit when Shift+Tab hits the container or a member in roving-member mode.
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
  if (memberIndex >= 0)
    return handleMemberTab(container, nodes, memberIndex, event, state, onShiftTabFromContainer)
  if (!matchesArrowGroupNode(container, event.target)) return false
  if (!state.containerTabStop) return false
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
    if (!state.containerTabStop) applyRovingMemberTabStops(nodes, state)

    return consumeArrowGroupKeyEvent(event)
  }
  const nextIndex = Math.min(Math.max(currentIndex + step, 0), nodes.length - 1)
  stepArrowGroupNodes(nodes, currentIndex, step, event)
  rememberDomArrowGroupEntry(nodes, state, nextIndex)
  if (!state.containerTabStop) applyRovingMemberTabStops(nodes, state)

  return true
}
