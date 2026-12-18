import {
  containsOrEquals,
  firstRendered,
  focusablesIn,
  TABBAR_CYCLE_GROUP_SELECTOR,
} from './webTabCycle.dom'

const PLAYLIST_ISLAND_SELECTOR = '[data-testid="playlist-actions-island"]'
const SEARCH_FIELD_ROW_SELECTOR = '[data-testid="search-field-row"]'
const LISTEN_SCREEN_SELECTOR = '[data-testid="listen-screen"]'
const WIDE_TOP_ACTIONS_SELECTOR = '[data-testid="wide-top-actions"]'
const REFRESH_BUTTON_SELECTOR = '[aria-label="Обновить"]'
const HELP_BUTTON_SELECTOR = '[aria-label="Онбординг и помощь"]'
const BACK_BUTTON_SELECTOR = '[aria-label="Назад"]'
const ACTIVE_TAB_SELECTOR = '[role="tab"][aria-selected="true"]'
// Listen leads its cluster with refresh, then the tour button: document order
// inside the listen screen decides, so the wrap visits each action once.
const LISTEN_ACTIONS_SELECTOR = `${REFRESH_BUTTON_SELECTOR}, ${HELP_BUTTON_SELECTOR}`

/** Ordered chrome stops of the page: the first always, the second on two-stop pages. */
interface TabCycleChrome {
  first: unknown
  second: null | unknown
}

const firstFocusableIn = (root: unknown, selector: string): null | unknown => {
  const container = firstRendered(root, selector)
  if (container === null) return null

  return focusablesIn(container)[0] ?? null
}

const asChrome = (first: null | unknown, second: null | unknown): null | TabCycleChrome => {
  if (first === null || first === undefined) return null
  if (second === null || second === undefined || second === first) return { first, second: null }

  return { first, second }
}

const resolveListenChrome = (root: unknown, listenScreen: unknown): null | TabCycleChrome => {
  const lead =
    firstFocusableIn(listenScreen, WIDE_TOP_ACTIONS_SELECTOR) ??
    firstRendered(listenScreen, LISTEN_ACTIONS_SELECTOR) ??
    firstFocusableIn(root, WIDE_TOP_ACTIONS_SELECTOR) ??
    firstRendered(root, HELP_BUTTON_SELECTOR)
  const help = firstRendered(listenScreen, HELP_BUTTON_SELECTOR)

  return asChrome(lead, help)
}

const resolveDefaultChrome = (root: unknown): null | TabCycleChrome => {
  const wideLead = firstFocusableIn(root, WIDE_TOP_ACTIONS_SELECTOR)
  const help = firstRendered(root, HELP_BUTTON_SELECTOR)
  if (wideLead !== null) return asChrome(wideLead, help)

  return asChrome(help, null)
}

/**
 * Resolves the page chrome stops from structure: playlist actions island and
 * search keep their single existing target; stack headers pair Back with the
 * tour button; Listen pairs its cluster lead with the tour button; the default
 * page pairs the wide top-actions lead with the tour button.
 * @param root - App root to query.
 * @returns Chrome stops in natural order, or null when the page has no chrome.
 */
export const findTabCycleChrome = (root: unknown): null | TabCycleChrome => {
  const playlistIsland = firstRendered(root, PLAYLIST_ISLAND_SELECTOR)
  if (playlistIsland !== null) {
    const controls = focusablesIn(playlistIsland)

    return asChrome(controls[controls.length - 1] ?? null, null)
  }
  if (firstRendered(root, SEARCH_FIELD_ROW_SELECTOR) !== null) {
    const target =
      firstRendered(root, ACTIVE_TAB_SELECTOR) ?? firstRendered(root, HELP_BUTTON_SELECTOR)

    return asChrome(target, null)
  }
  const back = firstRendered(root, BACK_BUTTON_SELECTOR)
  if (back !== null) return asChrome(back, firstRendered(root, HELP_BUTTON_SELECTOR))

  const listenScreen = firstRendered(root, LISTEN_SCREEN_SELECTOR)
  if (listenScreen !== null) return resolveListenChrome(root, listenScreen)

  return resolveDefaultChrome(root)
}

/**
 * The tab bar's single native tab stop (the active destination), resolved from
 * the tablist group or the selected tab attribute.
 * @param root - App root to query.
 * @param tabbables - Ordered page tab stops.
 * @returns The tab bar stop, or null when the page has no tab bar.
 */
export const findTabBarCycleStop = (root: unknown, tabbables: unknown[]): null | unknown => {
  const active = firstRendered(root, ACTIVE_TAB_SELECTOR)
  if (active !== null && tabbables.includes(active)) return active
  const tablist = firstRendered(root, TABBAR_CYCLE_GROUP_SELECTOR)
  if (tablist === null) return null

  return tabbables.find(node => containsOrEquals(tablist, node)) ?? null
}

/**
 * Legacy single top-right wrap target: the page's first chrome stop.
 * @param root - App root to query.
 * @returns First chrome stop, or null.
 */
export const findTopRightTabCycleTarget = (root: unknown): null | unknown =>
  findTabCycleChrome(root)?.first ?? null

/**
 * The chrome stop right before the content region in the natural order.
 * @param root - App root to query.
 * @returns Second chrome stop when present, otherwise the first.
 */
export const findPrecedingChromeTarget = (root: unknown): null | unknown => {
  const chrome = findTabCycleChrome(root)
  if (chrome === null) return null

  return chrome.second ?? chrome.first
}
