export const FULLSCREEN_PLAYER_SELECTOR = '[data-fullscreen-player="true"]'

interface DomMarkerNode {
  dataset: Record<string, string>
}

const isDomMarkerNode = (node: unknown): node is DomMarkerNode =>
  typeof node === 'object' && node !== null && 'dataset' in node

/**
 * Marks the expanded fullscreen player surface: the page Tab cycle resolves
 * the player's own controls as the page while the marker is present and
 * returns to the regular page plan once the player collapses. Non-DOM nodes
 * and non-web platforms are ignored.
 * @param node - Player surface DOM node.
 * @param isExpanded - Whether the player currently owns the screen.
 */
export const markFullscreenPlayer = (node: unknown, isExpanded: boolean) => {
  if (!isDomMarkerNode(node)) return
  if (isExpanded) node.dataset.fullscreenPlayer = 'true'
  else delete node.dataset.fullscreenPlayer
}
