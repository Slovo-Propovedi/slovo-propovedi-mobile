import { LIST_FOCUS_STOP_ATTRIBUTE } from '../list-navigation/containerMarker'
import { firstRendered, focusDomNode, isRenderedElement, readQuery } from './webTabCycle.dom'

const LIST_STOP_SELECTOR = `[${LIST_FOCUS_STOP_ATTRIBUTE}]`

/**
 * Focuses the list's roving stop inside a list-focus container, preferring the
 * rendered stop that currently owns the roving `tabindex=0` (the first row, or
 * the remembered/last focused one) and falling back to the first rendered stop.
 * Header chrome excludes (favorites, menu) carry no stop marker and are never
 * chosen as the list entry target.
 * @param root - List container DOM node.
 * @returns True when a stop node took focus.
 */
export const focusFirstListStopIn = (root: unknown): boolean => {
  const rovingStop = firstRendered(root, LIST_STOP_SELECTOR)
  if (rovingStop !== null) return focusDomNode(rovingStop)
  const fallbackStop = readQuery(root, LIST_STOP_SELECTOR).find(isRenderedElement) ?? null

  return focusDomNode(fallbackStop)
}
