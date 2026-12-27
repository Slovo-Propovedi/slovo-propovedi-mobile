export const FULLSCREEN_PLAYER_ATTRIBUTE = 'data-fullscreen-player'
export const FULLSCREEN_PLAYER_SELECTOR = `[${FULLSCREEN_PLAYER_ATTRIBUTE}="true"]`
export const PLAYER_TRANSPORT_ATTRIBUTE = 'data-player-transport'
export const PLAYER_ACTIONS_ATTRIBUTE = 'data-player-actions'
const MERGED_BOTTOM_BAR_ATTRIBUTE = 'data-merged-bottom-bar'
const WIDE_TABBAR_ATTRIBUTE = 'data-wide-tabbar'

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
 * Sets or clears a boolean data marker on a DOM node (native/non-DOM nodes
 * are ignored).
 * @param node - Host node.
 * @param attribute - Data attribute name.
 * @param active - Whether the marker should be present.
 */
export const markDomAttribute = (node: unknown, attribute: string, active: boolean): void => {
  setDomAttribute(node, attribute, active ? 'true' : null)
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

const hasMarkerAttribute = (node: unknown, attribute: string): boolean => {
  if (typeof node !== 'object' || node === null) return false
  const getAttribute = Reflect.get(node, 'getAttribute')
  if (typeof getAttribute !== 'function') return false

  return getAttribute.call(node, attribute) === 'true'
}

/**
 * Reads whether a node carries the compact merged bottom-line marker.
 * @param node - Candidate tab bar container (real or fake DOM node).
 * @returns True when the bottom chrome rests in the merged one-line pose.
 */
export const isMergedBottomBarMarked = (node: unknown): boolean =>
  hasMarkerAttribute(node, MERGED_BOTTOM_BAR_ATTRIBUTE)

/**
 * Marks the wide (desktop/tablet) layout's top tab bar: the page Tab cycle
 * keeps the top row in its left-to-right order (Back → tab bar → cluster)
 * instead of the compact order (bottom tab bar → Back → cluster).
 * @param node - Tab bar container DOM node.
 * @param isWide - Whether the bottom chrome rests in the wide top-row layout.
 */
export const markWideTabbar = (node: unknown, isWide: boolean) => {
  setDomAttribute(node, WIDE_TABBAR_ATTRIBUTE, isWide ? 'true' : null)
}

/**
 * Reads whether a node carries the wide top-tab-bar marker.
 * @param node - Candidate tab bar container (real or fake DOM node).
 * @returns True when the tab bar sits in the wide top row.
 */
export const isWideTabbarMarked = (node: unknown): boolean =>
  hasMarkerAttribute(node, WIDE_TABBAR_ATTRIBUTE)
