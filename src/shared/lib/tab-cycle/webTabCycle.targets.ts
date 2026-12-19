import { firstRendered, focusablesIn, renderedMatches } from './webTabCycle.dom'

const PLAYLIST_ISLAND_SELECTOR = '[data-testid="playlist-actions-island"]'
const SEARCH_FIELD_ROW_SELECTOR = '[data-testid="search-field-row"]'
const LISTEN_SCREEN_SELECTOR = '[data-testid="listen-screen"]'
const SCREEN_TITLE_ROW_SELECTOR = '[data-testid="screen-title-row"]'
const WIDE_TOP_ACTIONS_SELECTOR = '[data-testid="wide-top-actions"]'
const REFRESH_BUTTON_SELECTOR = '[aria-label="Обновить"]'
const ADMIN_BUTTON_SELECTOR = '[aria-label="Админка"]'
const HELP_BUTTON_SELECTOR = '[aria-label="Онбординг и помощь"]'
const BACK_BUTTON_SELECTOR = '[aria-label="Назад"]'
const ACTIVE_TAB_SELECTOR = '[role="tab"][aria-selected="true"]'
// Listen's top cluster in DOM (visual left-to-right) order: refresh, the
// admin shield when rendered, then the tour button.
const LISTEN_ACTIONS_SELECTOR = [
  REFRESH_BUTTON_SELECTOR,
  ADMIN_BUTTON_SELECTOR,
  HELP_BUTTON_SELECTOR,
].join(', ')

/** Ordered top cluster of the page: the visual lead and the last control before content. */
export interface TabCycleChrome {
  last: unknown
  lead: unknown
}

const asChrome = (controls: unknown[]): null | TabCycleChrome => {
  const lead = controls[0]
  const last = controls[controls.length - 1]
  if (lead === undefined || last === undefined) return null

  return { last, lead }
}

const singleChrome = (node: null | unknown): null | TabCycleChrome =>
  node === null || node === undefined ? null : asChrome([node])

const containerControls = (root: unknown, selector: string): unknown[] =>
  focusablesIn(firstRendered(root, selector))

const resolveListenChrome = (root: unknown, listenScreen: unknown): null | TabCycleChrome => {
  const wideControls = containerControls(listenScreen, WIDE_TOP_ACTIONS_SELECTOR)
  if (wideControls.length > 0) return asChrome(wideControls)
  const rowControls = containerControls(listenScreen, SCREEN_TITLE_ROW_SELECTOR)
  if (rowControls.length > 0) return asChrome(rowControls)
  const actions = renderedMatches(listenScreen, LISTEN_ACTIONS_SELECTOR)
  if (actions.length > 0) return asChrome(actions)
  const rootWideControls = containerControls(root, WIDE_TOP_ACTIONS_SELECTOR)
  if (rootWideControls.length > 0) return asChrome(rootWideControls)

  return singleChrome(firstRendered(root, HELP_BUTTON_SELECTOR))
}

const resolveDefaultChrome = (root: unknown): null | TabCycleChrome => {
  const wideControls = containerControls(root, WIDE_TOP_ACTIONS_SELECTOR)
  if (wideControls.length > 0) return asChrome(wideControls)
  const rowControls = containerControls(root, SCREEN_TITLE_ROW_SELECTOR)
  if (rowControls.length > 0) return asChrome(rowControls)

  return singleChrome(firstRendered(root, HELP_BUTTON_SELECTOR))
}

/**
 * Resolves the page's top cluster from structure: the playlist actions island
 * keeps its single rightmost hinge; search keeps its active-tab hinge; stack
 * headers pair Back with the tour button; Listen resolves its top action
 * controls in visual order (refresh, admin shield, tour); other pages use
 * the wide top-actions or compact title-row controls, falling back to help.
 * @param root - App root to query.
 * @returns Cluster lead/last controls, or null when the page has no chrome.
 */
export const findTabCycleChrome = (root: unknown): null | TabCycleChrome => {
  const playlistIsland = firstRendered(root, PLAYLIST_ISLAND_SELECTOR)
  if (playlistIsland !== null) return asChrome(focusablesIn(playlistIsland).slice(-1))
  if (firstRendered(root, SEARCH_FIELD_ROW_SELECTOR) !== null)
    return singleChrome(
      firstRendered(root, ACTIVE_TAB_SELECTOR) ?? firstRendered(root, HELP_BUTTON_SELECTOR),
    )
  const back = firstRendered(root, BACK_BUTTON_SELECTOR)
  if (back !== null) {
    const help = firstRendered(root, HELP_BUTTON_SELECTOR)

    return asChrome(help === null || help === back ? [back] : [back, help])
  }
  const listenScreen = firstRendered(root, LISTEN_SCREEN_SELECTOR)
  if (listenScreen !== null) return resolveListenChrome(root, listenScreen)

  return resolveDefaultChrome(root)
}

/**
 * Topmost control of the page cluster: the forward wrap from the tab bar lands
 * here and the cluster then walks naturally left-to-right.
 * @param root - App root to query.
 * @returns Cluster lead control, or null when the page has no chrome.
 */
export const findTabCycleClusterLead = (root: unknown): null | unknown =>
  findTabCycleChrome(root)?.lead ?? null

/**
 * Last control of the page cluster: the stop right before the content in the
 * visual scan (backward region exits land here; forward enters regions here).
 * @param root - App root to query.
 * @returns Cluster last control, or null when the page has no chrome.
 */
export const findTabCycleClusterLast = (root: unknown): null | unknown =>
  findTabCycleChrome(root)?.last ?? null
