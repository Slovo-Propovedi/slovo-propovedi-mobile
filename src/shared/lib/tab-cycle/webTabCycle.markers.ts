export const FULLSCREEN_PLAYER_SELECTOR = '[data-fullscreen-player="true"]'
export const MERGED_BOTTOM_BAR_ATTRIBUTE = 'data-merged-bottom-bar'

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

const setDomAttribute = (node: unknown, name: string, value: null | string): void => {
  if (typeof node !== 'object' || node === null) return
  if (value === null) {
    const removeAttribute = Reflect.get(node, 'removeAttribute')
    if (typeof removeAttribute === 'function') removeAttribute.call(node, name)

    return
  }
  const setAttribute = Reflect.get(node, 'setAttribute')
  if (typeof setAttribute === 'function') setAttribute.call(node, name, value)
}

/**
 * Marks the compact merged bottom line (pill folded into the tab-bar row, bar
 * collapsed to one tab circle + search): the page Tab cycle reads this marker
 * to order the bottom-line stops by their visual left-to-right positions.
 * @param node - Tab bar container DOM node.
 * @param isMerged - Whether the bottom chrome currently rests in the merged line.
 */
export const markMergedBottomBar = (node: unknown, isMerged: boolean) => {
  setDomAttribute(node, MERGED_BOTTOM_BAR_ATTRIBUTE, isMerged ? 'true' : null)
}

/**
 * Reads whether a node carries the compact merged bottom-line marker.
 * @param node - Candidate tab bar container (real or fake DOM node).
 * @returns True when the bottom chrome rests in the merged one-line pose.
 */
export const isMergedBottomBarMarked = (node: unknown): boolean => {
  if (typeof node !== 'object' || node === null) return false
  const getAttribute = Reflect.get(node, 'getAttribute')
  if (typeof getAttribute !== 'function') return false

  return getAttribute.call(node, MERGED_BOTTOM_BAR_ATTRIBUTE) === 'true'
}
