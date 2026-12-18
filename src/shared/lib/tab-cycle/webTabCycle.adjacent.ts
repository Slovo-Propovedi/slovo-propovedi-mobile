import {
  isListFocusExcluded,
  LIST_FOCUS_ENTERED_SELECTOR,
} from '../list-navigation/containerMarker'
import { containsOrEquals, findTabCycleTabbables, isRecord, readQuery } from './webTabCycle.dom'

/**
 * Whether a Tab target belongs to an entered roving list: the list handler
 * owns that key (it jumps over its rows), so the page cycle must not also
 * process it. Header controls inside a list container that is not entered stay
 * with the page cycle and the natural Tab order.
 * @param target - Keyboard event target.
 * @returns True when the target sits inside an entered list container.
 */
export const isInsideListFocus = (target: unknown): boolean => {
  if (isListFocusExcluded(target)) return false
  if (!isRecord(target) || typeof target.closest !== 'function') return false

  return target.closest(LIST_FOCUS_ENTERED_SELECTOR) !== null
}

/**
 * Finds the tabbable element right after or before a container in document
 * order, ignoring everything inside the container. A roving list uses it to
 * skip all its rows as one Tab step and land on the next control outside.
 * @param root - App root the tabbables are read from.
 * @param container - List wrapper element whose subtree is skipped.
 * @param direction - Forward targets the next tabbable, backward the previous.
 * @returns The adjacent tabbable node, or null when the list edge has none.
 */
export const findAdjacentTabbableOutside = (
  root: unknown,
  container: unknown,
  direction: 'next' | 'previous',
): null | unknown => {
  if (!isRecord(root) || !isRecord(container)) return null
  const documentOrder = readQuery(root, '*')
  const containerIndex = documentOrder.findIndex(node => node === container)
  if (containerIndex < 0) return null
  const tabbables = findTabCycleTabbables(root)
  const isInside = (node: unknown) => containsOrEquals(container, node)
  const nodeIndex = (node: unknown) => documentOrder.indexOf(node)
  const candidates = tabbables.filter(node => !isInside(node) || isListFocusExcluded(node))
  const before = candidates.filter(node => {
    const index = nodeIndex(node)

    return index >= 0 && index < containerIndex
  })
  if (direction === 'previous') return before.length === 0 ? null : before[before.length - 1]

  // Excluded chrome before the roving rows (e.g. the fullscreen queue header)
  // is not an exit target of the rows: only an excluded subtree that follows
  // the last roving stop (the «Создать плейлист» footer) is adjacent ahead.
  const lastRowIndex = tabbables
    .filter(node => isInside(node) && !isListFocusExcluded(node))
    .reduce<number>((last, node) => Math.max(last, nodeIndex(node)), containerIndex)

  return (
    candidates.find(node => {
      const index = nodeIndex(node)

      return index > containerIndex && (!isInside(node) || index > lastRowIndex)
    }) ?? null
  )
}
