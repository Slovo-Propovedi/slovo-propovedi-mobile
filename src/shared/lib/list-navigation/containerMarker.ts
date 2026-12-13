// DOM marker of an opt-in list-focus container. The player's window-level
// shortcuts read it through `LIST_FOCUS_CONTAINER_SELECTOR` and stay out of a
// list that owns the keyboard.
export const LIST_FOCUS_CONTAINER_SELECTOR = '[data-list-focus]'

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
