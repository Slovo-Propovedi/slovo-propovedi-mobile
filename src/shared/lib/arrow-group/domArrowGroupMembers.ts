import { ARROW_HINT_SCOPE_ATTRIBUTE, type ArrowHintGroup } from './arrowHint'
import { queryDomElements, queryDomNodes } from './domQuery'

const HIDDEN_SELECTOR = '[inert], [aria-hidden="true"]'

/**
 * Reports whether a group member is exposed: not inside an inert or aria-hidden
 * subtree, such as the compact pill's hidden prev/next slots.
 * @param node - Candidate member node.
 * @returns True when the member can be part of the roving group.
 */
export const isExposedArrowMember = (node: unknown): boolean => {
  if (typeof node !== 'object' || node === null) return true
  const closest = Reflect.get(node, 'closest')
  if (typeof closest !== 'function') return true

  return closest.call(node, HIDDEN_SELECTOR) === null
}

const readLeft = (node: unknown): null | number => {
  if (typeof node !== 'object' || node === null) return null
  const readRect = Reflect.get(node, 'getBoundingClientRect')
  if (typeof readRect !== 'function') return null
  const rect: unknown = readRect.call(node)
  if (typeof rect !== 'object' || rect === null) return null
  const left = Reflect.get(rect, 'left')

  return typeof left === 'number' && Number.isFinite(left) ? left : null
}

/**
 * Orders the group members left to right when every member exposes a visual
 * rect (visual order per WCAG 2.4.3), keeping DOM order otherwise.
 * @param nodes - Member nodes in DOM order.
 * @returns Members in roving order.
 */
export const orderArrowMembers = (nodes: unknown[]): unknown[] => {
  const entries: { left: number; node: unknown }[] = []
  for (const node of nodes) {
    const left = readLeft(node)
    if (left === null) return nodes
    entries.push({ left, node })
  }

  return entries
    .map((entry, index) => ({ ...entry, index }))
    .sort((a, b) => (a.left === b.left ? a.index - b.index : a.left - b.left))
    .map(entry => entry.node)
}

const readOwnerDocument = (node: unknown): unknown => {
  if (typeof node === 'object' && node !== null) {
    const ownerDocument = Reflect.get(node, 'ownerDocument')
    if (ownerDocument !== null && typeof ownerDocument === 'object') return ownerDocument
  }

  return typeof document === 'undefined' ? null : document
}

/**
 * Finds sibling member containers marked as part of an arrow hint group.
 * @param container - Canonical group container.
 * @param group - Hint group kind.
 * @returns Extra member roots of the group.
 */
export const queryArrowGroupScopes = (container: unknown, group?: ArrowHintGroup): unknown[] => {
  if (group === undefined) return []
  const ownerDocument = readOwnerDocument(container)
  if (ownerDocument === null) return []

  return queryDomElements(ownerDocument, `[${ARROW_HINT_SCOPE_ATTRIBUTE}="${group}"]`).filter(
    scope => scope !== container,
  )
}

/**
 * Queries every focusable member of an arrow group across its canonical
 * container and any scoped member roots, dropping hidden members and ordering
 * the result visually.
 * @param container - Canonical group container.
 * @param selector - CSS selector of the group's focusable members.
 * @param group - Hint group kind selecting the scoped member roots.
 * @returns Ordered, exposed member nodes.
 */
export const queryArrowGroupMembers = (
  container: unknown,
  selector: string,
  group?: ArrowHintGroup,
): unknown[] => {
  const roots = [container, ...queryArrowGroupScopes(container, group)]
  const nodes = roots.flatMap(root => queryDomNodes(root, selector))

  return orderArrowMembers(nodes.filter(isExposedArrowMember))
}
