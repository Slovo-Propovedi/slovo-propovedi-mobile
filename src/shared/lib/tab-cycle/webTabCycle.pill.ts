import { ARROW_HINT_ATTRIBUTE } from '../arrow-group/arrowHint'
import { queryArrowGroupScopes } from '../arrow-group/domArrowGroupMembers'
import { DOM_ARROW_GROUP_ENTRY_ATTRIBUTE } from '../arrow-group/domArrowGroupMemory.lib'
import {
  containsOrEquals,
  focusablesIn,
  isRecord,
  isRenderedElement,
  isRenderedNode,
  readQuery,
} from './webTabCycle.dom'
import { PLAYER_TRANSPORT_ATTRIBUTE } from './webTabCycle.markers'

const PILL_SELECTOR = '[role="link"]'
const ENTRY_MARKER_SELECTOR = `[${DOM_ARROW_GROUP_ENTRY_ATTRIBUTE}="true"]`
const TRANSPORT_SELECTOR = `[${PLAYER_TRANSPORT_ATTRIBUTE}="true"]`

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
 * @param entry - Global entry marker resolved for the page, when present.
 * @returns The marked member, or null when the container has none.
 */
const findMarkedEntryMember = (
  container: unknown,
  entry: null | unknown = null,
): null | unknown => {
  const inside = readQuery(container, ENTRY_MARKER_SELECTOR).find(isRenderedElement)
  if (inside !== undefined) return inside
  if (!isPillGroupContainer(container)) return null
  if (entry !== null) return entry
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
 * @param entry - Global entry marker resolved for the page, when present.
 * @returns The pill container, or null when there is no pill on the page.
 */
export const findPill = (root: unknown, entry: null | unknown = null): null | unknown => {
  const links = readQuery(root, PILL_SELECTOR).filter(isRenderedElement)
  const withMarker = links.find(link => findMarkedEntryMember(link, entry) !== null)
  if (withMarker !== undefined) return withMarker

  return links.find(isPillGroupContainer) ?? null
}

/**
 * Finds the pill group's remembered entry member, scoped to the pill island
 * and its pill-scoped roots so a foreign arrow group marker is ignored.
 * @param root - App root to query.
 * @returns The marked member, or null when the group has none.
 */
export const findPillEntry = (root: unknown): null | unknown => {
  const pill = findPill(root)
  if (pill === null) return null

  return findMarkedEntryMember(pill)
}

/**
 * The stop that represents the pill region: on touch web the island itself is
 * the Tab stop; on non-touch web the island is not focusable and the group's
 * remembered (roving) button is the entry stop.
 * @param pill - Pill container, or null.
 * @param entry - Global entry marker resolved for the page, when present.
 * @returns The node the page cycle should focus for the pill stop.
 */
export const resolvePillStop = (
  pill: null | unknown,
  entry: null | unknown = null,
): null | unknown => {
  if (pill === null) return null
  if (isRenderedNode(pill)) return pill

  return entry ?? findMarkedEntryMember(pill) ?? focusablesIn(pill)[0] ?? pill
}

/**
 * Reports whether a focus target belongs to the pill group: the island itself,
 * its scoped member roots or the persistent-transport layer.
 * @param pill - Pill island container, or null.
 * @param target - Event focus target.
 * @returns True when the target is a pill-group member.
 */
export const isPillGroupTarget = (pill: null | unknown, target: unknown): boolean => {
  if (pill === null) return false
  if (containsOrEquals(pill, target)) return true
  if (queryArrowGroupScopes(pill, 'pill').some(scope => containsOrEquals(scope, target)))
    return true
  if (!isRecord(target) || typeof target.closest !== 'function') return false

  return target.closest(TRANSPORT_SELECTOR) !== null
}
