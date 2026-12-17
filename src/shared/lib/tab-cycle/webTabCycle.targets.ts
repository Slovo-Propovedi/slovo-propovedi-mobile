import { firstRendered, focusablesIn } from './webTabCycle.dom'

const PLAYLIST_ISLAND_SELECTOR = '[data-testid="playlist-actions-island"]'
const SEARCH_FIELD_ROW_SELECTOR = '[data-testid="search-field-row"]'
const LISTEN_SCREEN_SELECTOR = '[data-testid="listen-screen"]'
const WIDE_TOP_ACTIONS_SELECTOR = '[data-testid="wide-top-actions"]'
const HELP_BUTTON_SELECTOR = '[aria-label="Онбординг и помощь"]'
const ACTIVE_TAB_SELECTOR = '[role="tab"][aria-selected="true"]'

const firstTopRightControl = (root: unknown): null | unknown => {
  const wideActions = firstRendered(root, WIDE_TOP_ACTIONS_SELECTOR)
  if (wideActions !== null) {
    const first = focusablesIn(wideActions)[0]
    if (first !== undefined) return first
  }

  return firstRendered(root, HELP_BUTTON_SELECTOR)
}

export const findTopRightTabCycleTarget = (root: unknown): null | unknown => {
  const playlistIsland = firstRendered(root, PLAYLIST_ISLAND_SELECTOR)
  if (playlistIsland !== null) {
    const controls = focusablesIn(playlistIsland)

    return controls[controls.length - 1] ?? null
  }
  if (firstRendered(root, SEARCH_FIELD_ROW_SELECTOR) !== null)
    return firstRendered(root, ACTIVE_TAB_SELECTOR) ?? firstRendered(root, HELP_BUTTON_SELECTOR)

  const listenScreen = firstRendered(root, LISTEN_SCREEN_SELECTOR)
  if (listenScreen !== null)
    return firstRendered(listenScreen, HELP_BUTTON_SELECTOR) ?? firstTopRightControl(root)

  return firstTopRightControl(root)
}
