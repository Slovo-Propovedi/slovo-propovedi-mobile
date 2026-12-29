import { ARROW_HINT_ATTRIBUTE } from '../arrow-group/arrowHint'
import { queryArrowGroupScopes } from '../arrow-group/domArrowGroupMembers'
import { DOM_ARROW_GROUP_ENTRY_ATTRIBUTE } from '../arrow-group/domArrowGroupMemory.lib'
import {
  focusablesIn,
  isRecord,
  isRenderedElement,
  isRenderedNode,
  readQuery,
} from './webTabCycle.dom'

const PILL_SELECTOR = '[role="link"]'
const ENTRY_MARKER_SELECTOR = `[${DOM_ARROW_GROUP_ENTRY_ATTRIBUTE}="true"]`

const isPillGroupContainer = (node: unknown): boolean =>
  isRecord(node) &&
  typeof node.getAttribute === 'function' &&
  node.getAttribute(ARROW_HINT_ATTRIBUTE) === 'pill'

/**
 * Finds the marked entry member of a roving group container (its remembered
 * button, which stays `tabindex=-1` natively but is the backward entry target).
 * The pill group also spans its scoped sibling layer (persistent transport), so
 * the marker may live outside the island subtree.
 * @param container - Group container element.
 * @returns The marked member, or null when the container has none.
 */
const findMarkedEntryMember = (container: unknown): null | unknown => {
  const inside = readQuery(container, ENTRY_MARKER_SELECTOR).find(isRenderedElement)
  if (inside !== undefined) return inside
  if (!isPillGroupContainer(container)) return null
  for (const scope of queryArrowGroupScopes(container, 'pill')) {
    const scoped = readQuery(scope, ENTRY_MARKER_SELECTOR).find(isRenderedElement)
    if (scoped !== undefined) return scoped
  }

  return null
}

// Reverse Tab enters a roving group through its remembered button instead of
// its container (island), mirroring the forward button → exit step.
export const backwardStepTarget = (node: unknown): unknown => findMarkedEntryMember(node) ?? node

/**
 * Finds the mini-pill island container: the rendered link with a marked entry
 * member. The island itself may be `tabindex=-1` on non-touch platforms, so a
 * rendered element check (not a tabbable-node check) is used.
 * @param root - App root to query.
 * @returns The pill container, or null when there is no pill on the page.
 */
export const findPill = (root: unknown): null | unknown =>
  readQuery(root, PILL_SELECTOR)
    .filter(isRenderedElement)
    .find(link => findMarkedEntryMember(link) !== null) ?? null

/**
 * The stop that represents the pill region: on touch web the island itself is
 * the Tab stop; on non-touch web the island is not focusable and the group's
 * remembered (roving) button is the entry stop.
 * @param pill - Pill container, or null.
 * @returns The node the page cycle should focus for the pill stop.
 */
export const resolvePillStop = (pill: null | unknown): null | unknown => {
  if (pill === null) return null
  if (isRenderedNode(pill)) return pill

  return findMarkedEntryMember(pill) ?? focusablesIn(pill)[0] ?? pill
}
