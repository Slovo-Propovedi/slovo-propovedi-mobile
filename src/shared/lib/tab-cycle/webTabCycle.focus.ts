import { containsOrEquals, findRenderedFocusables, isRecord } from './webTabCycle.dom'

const readActiveElement = (): unknown => {
  if (typeof document === 'undefined') return null

  return Reflect.get(document, 'activeElement') ?? null
}

/**
 * Focuses a DOM node and verifies the browser actually moved focus there: a
 * hidden or detached target ignores `.focus()`, leaving `activeElement` where
 * it was. When no document exists (unit tests) the call is trusted.
 * @param node - Candidate DOM node (or fake test node).
 * @returns True only when the node holds real DOM focus afterwards.
 */
export const focusDomNodeVerified = (node: unknown): boolean => {
  if (!isRecord(node) || typeof node.focus !== 'function') return false
  node.focus()
  const active = readActiveElement()
  if (active === null || active === undefined) return true

  return active === node || containsOrEquals(node, active)
}

/**
 * First rendered focusable element of a region container (tabindex=-1 included).
 * @param root - Region container to query.
 * @returns First rendered focusable node, or null.
 */
export const firstRenderedFocusable = (root: unknown): null | unknown =>
  findRenderedFocusables(root)[0] ?? null
