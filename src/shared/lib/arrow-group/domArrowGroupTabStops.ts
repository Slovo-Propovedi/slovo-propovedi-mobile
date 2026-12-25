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
  if (typeof node.setAttribute === 'function') node.setAttribute('tabindex', String(value))
}

/**
 * Applies the group's single member tab stop: the remembered member gets 0,
 * every other member is skipped by native Tab.
 * @param nodes - Focusable member nodes in document order.
 * @param state - Per-group roving memory.
 */
export const applyRovingMemberTabStops = (nodes: unknown[], state: DomArrowGroupState): void => {
  const entryIndex = resolveDomArrowGroupEntryIndex(nodes, state.rememberedIndex)
  nodes.forEach((node, index) => applyTabIndex(node, index === entryIndex ? 0 : -1))
}

/**
 * Disarms a DOM arrow group: the container and every member leave the tab
 * order, so an inert (covered) group cannot leave a ghost Tab stop behind.
 * @param container - Group container host.
 * @param nodes - Focusable member nodes in document order.
 */
export const disarmDomArrowGroupTabStops = (container: unknown, nodes: unknown[]): void => {
  applyTabIndex(container, -1)
  nodes.forEach(node => applyTabIndex(node, -1))
}

/**
 * Arms a DOM arrow group. With the container as its tab stop the container is
 * the single native Tab stop and every member is skipped by native Tab; in
 * roving-member mode (a non-focusable host such as the non-touch mini pill)
 * the container leaves the tab order and the remembered member carries the
 * group's single tab stop. The remembered member always carries the entry
 * marker for backward page wraps.
 * @param container - Group container host.
 * @param nodes - Focusable member nodes in document order.
 * @param state - Per-group roving memory.
 */
export const armDomArrowGroupTabStops = (
  container: unknown,
  nodes: unknown[],
  state: DomArrowGroupState,
): void => {
  if (!state.containerTabStop) {
    applyTabIndex(container, -1)
    rememberDomArrowGroupEntry(nodes, state, state.rememberedIndex)
    applyRovingMemberTabStops(nodes, state)

    return
  }
  applyTabIndex(container, 0)
  nodes.forEach(node => applyTabIndex(node, -1))
  rememberDomArrowGroupEntry(nodes, state, state.rememberedIndex)
}
