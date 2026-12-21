// DOM marker of an opt-in list-focus container. The player's window-level
// shortcuts read it through `LIST_FOCUS_CONTAINER_SELECTOR` and stay out of a
// list that owns the keyboard.
export const LIST_FOCUS_CONTAINER_SELECTOR = '[data-list-focus]'
export const LIST_FOCUS_ENTERED_SELECTOR = '[data-list-focus][data-list-focus-entered]'

// A subtree inside a list container that is NOT part of the roving list (e.g.
// the «Создать плейлист» footer row): a normal tab stop outside the rove and
// its boundary chain, so list keys aimed at it must stay with the browser.
const LIST_FOCUS_EXCLUDE_SELECTOR = '[data-list-focus-exclude]'

// A DOM marker on the list's roving stops (row, ⋯ menu, extra member stops).
// The page cycle uses it to collapse a list region to its roving stop and to
// ignore nested controls that are not part of the rove (e.g. a row heart).
export const LIST_FOCUS_STOP_ATTRIBUTE = 'data-list-focus-stop'

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

/**
 * Marks a list roving stop DOM node so the page cycle recognizes it.
 * @param node - The stop's DOM node; non-DOM nodes are ignored.
 */
export const markListFocusStop = (node: unknown) => {
  if (!isRecord(node)) return
  const setAttribute = node.setAttribute
  if (typeof setAttribute !== 'function') return
  setAttribute.call(node, LIST_FOCUS_STOP_ATTRIBUTE, 'true')
}

interface ListFocusContainerNode {
  dataset: Record<string, string>
}

const isDomContainerNode = (node: unknown): node is ListFocusContainerNode =>
  typeof node === 'object' && node !== null && 'dataset' in node

/**
 * Marks a DOM container as the owner of keyboard-list keys (web wiring layer).
 * @param node - The container's DOM node; non-DOM nodes are ignored.
 */
export const markListFocusContainer = (node: unknown) => {
  if (!isDomContainerNode(node)) return

  node.dataset.listFocus = 'true'
}

/**
 * Marks a DOM list-focus container as entered or at rest. The page Tab cycle
 * owns Tab for header controls inside the container until the list is entered;
 * afterwards the list handler owns the key and exits as one step.
 * @param node - The container's DOM node; non-DOM nodes are ignored.
 * @param isEntered - Whether the roving list currently owns focus.
 */
export const markListFocusEntered = (node: unknown, isEntered: boolean) => {
  if (!isDomContainerNode(node)) return
  if (isEntered) node.dataset.listFocusEntered = 'true'
  else delete node.dataset.listFocusEntered
}

/**
 * Marks a DOM subtree as excluded from its enclosing list-focus container.
 * @param node - The excluded wrapper's DOM node; non-DOM nodes are ignored.
 */
export const markListFocusExcluded = (node: unknown) => {
  if (!isDomContainerNode(node)) return

  node.dataset.listFocusExclude = 'true'
}

/**
 * Whether a node sits inside an excluded subtree of a list-focus container.
 * @param target - DOM node (or event target) to test.
 * @returns True when the node or an ancestor carries the exclusion marker.
 */
export const isListFocusExcluded = (target: unknown): boolean => {
  if (typeof target !== 'object' || target === null || !('closest' in target)) return false
  const closest = target.closest
  if (typeof closest !== 'function') return false

  return closest.call(target, LIST_FOCUS_EXCLUDE_SELECTOR) !== null
}

/**
 * Whether a keyboard event originated inside an excluded list subtree.
 * @param event - Raw DOM keyboard event-like payload.
 * @returns True when the event target sits inside an excluded subtree.
 */
export const isListFocusExcludedEvent = (event: unknown): boolean => {
  if (typeof event !== 'object' || event === null || !('target' in event)) return false

  return isListFocusExcluded(Reflect.get(event, 'target'))
}
