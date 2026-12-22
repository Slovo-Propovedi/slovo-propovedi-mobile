import { firstRendered, focusablesIn, renderedMatches } from './webTabCycle.dom'

const PLAYLIST_ISLAND_SELECTOR = '[data-testid="playlist-actions-island"]'
const HEADER_CLUSTER_SELECTOR = '[data-testid="header-cluster"]'
const SEARCH_FIELD_ROW_SELECTOR = '[data-testid="search-field-row"]'
const LISTEN_SCREEN_SELECTOR = '[data-testid="listen-screen"]'
const SCREEN_TITLE_ROW_SELECTOR = '[data-testid="screen-title-row"]'
const WIDE_TOP_ACTIONS_SELECTOR = '[data-testid="wide-top-actions"]'
const REFRESH_BUTTON_SELECTOR = '[aria-label="Обновить"]'
const ADMIN_BUTTON_SELECTOR = '[aria-label="Админка"]'
const HELP_BUTTON_SELECTOR = '[aria-label="Онбординг и помощь"]'
const BACK_BUTTON_SELECTOR = '[aria-label="Назад"]'
// Listen's top cluster in DOM (visual left-to-right) order: refresh, the
// admin shield when rendered, then the tour button.
const LISTEN_ACTIONS_SELECTOR = [
  REFRESH_BUTTON_SELECTOR,
  ADMIN_BUTTON_SELECTOR,
  HELP_BUTTON_SELECTOR,
].join(', ')

const containerControls = (root: unknown, selector: string): unknown[] =>
  focusablesIn(firstRendered(root, selector))

const resolveListenControls = (root: unknown, listenScreen: unknown): unknown[] => {
  const wideControls = containerControls(listenScreen, WIDE_TOP_ACTIONS_SELECTOR)
  if (wideControls.length > 0) return wideControls
  const rowControls = containerControls(listenScreen, SCREEN_TITLE_ROW_SELECTOR)
  if (rowControls.length > 0) return rowControls
  const actions = renderedMatches(listenScreen, LISTEN_ACTIONS_SELECTOR)
  if (actions.length > 0) return actions
  const rootWideControls = containerControls(root, WIDE_TOP_ACTIONS_SELECTOR)
  if (rootWideControls.length > 0) return rootWideControls
  const help = firstRendered(root, HELP_BUTTON_SELECTOR)

  return help === null ? [] : [help]
}

const resolveHeaderClusterControls = (root: unknown): unknown[] => {
  const headerCluster = firstRendered(root, HEADER_CLUSTER_SELECTOR)
  if (headerCluster === null) return []

  return focusablesIn(headerCluster)
}

const resolveDefaultControls = (root: unknown): unknown[] => {
  const clusterControls = resolveHeaderClusterControls(root)
  if (clusterControls.length > 0) return clusterControls
  const wideControls = containerControls(root, WIDE_TOP_ACTIONS_SELECTOR)
  if (wideControls.length > 0) return wideControls
  const rowControls = containerControls(root, SCREEN_TITLE_ROW_SELECTOR)
  if (rowControls.length > 0) return rowControls
  const help = firstRendered(root, HELP_BUTTON_SELECTOR)

  return help === null ? [] : [help]
}

/**
 * Resolves the page's post-tab-bar top-right cluster in visual order: the
 * playlist actions island controls, the stack header's tour button, Listen's
 * top action controls, or the default page's top-actions/title-row controls.
 * Search has no post-tab-bar cluster: its active tab is the last stop and
 * wraps straight to the page top.
 * @param root - App root to query.
 * @returns Cluster controls in forward Tab order (empty when the page has none).
 */
export const findTabCycleClusterControls = (root: unknown): unknown[] => {
  const playlistIsland = firstRendered(root, PLAYLIST_ISLAND_SELECTOR)
  if (playlistIsland !== null) return focusablesIn(playlistIsland)
  if (firstRendered(root, SEARCH_FIELD_ROW_SELECTOR) !== null) return []
  const back = firstRendered(root, BACK_BUTTON_SELECTOR)
  if (back !== null) {
    // Stack headers group their right-side controls in a shared cluster row
    // (tour, save, delete, menu): all of them follow the back/tabbar stops.
    const clusterControls = resolveHeaderClusterControls(root)
    if (clusterControls.length > 0) return clusterControls
    const help = firstRendered(root, HELP_BUTTON_SELECTOR)

    return help === null || help === back ? [] : [help]
  }
  const listenScreen = firstRendered(root, LISTEN_SCREEN_SELECTOR)
  if (listenScreen !== null) return resolveListenControls(root, listenScreen)

  return resolveDefaultControls(root)
}

/**
 * First control of the post-tab-bar cluster: the first stop after the tab bar.
 * @param root - App root to query.
 * @returns Cluster lead control, or null when the page has no cluster.
 */
export const findTabCycleClusterLead = (root: unknown): null | unknown =>
  findTabCycleClusterControls(root)[0] ?? null

/**
 * Last control of the post-tab-bar cluster: backward exits from content
 * regions (sliders) land here and forward wraps enter the page top after it.
 * @param root - App root to query.
 * @returns Cluster last control, or null when the page has no cluster.
 */
export const findTabCycleClusterLast = (root: unknown): null | unknown => {
  const controls = findTabCycleClusterControls(root)

  return controls[controls.length - 1] ?? null
}
