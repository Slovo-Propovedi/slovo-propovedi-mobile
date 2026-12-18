import { firstRendered, focusablesIn } from './webTabCycle.dom'

const PLAYLIST_ISLAND_SELECTOR = '[data-testid="playlist-actions-island"]'
const SEARCH_FIELD_ROW_SELECTOR = '[data-testid="search-field-row"]'
const LISTEN_SCREEN_SELECTOR = '[data-testid="listen-screen"]'
const WIDE_TOP_ACTIONS_SELECTOR = '[data-testid="wide-top-actions"]'
const REFRESH_BUTTON_SELECTOR = '[aria-label="Обновить"]'
const HELP_BUTTON_SELECTOR = '[aria-label="Онбординг и помощь"]'
const ACTIVE_TAB_SELECTOR = '[role="tab"][aria-selected="true"]'
// Listen leads its cluster with refresh, then the tour button: document order
// inside the listen screen decides, so the wrap visits each action once.
const LISTEN_ACTIONS_SELECTOR = `${REFRESH_BUTTON_SELECTOR}, ${HELP_BUTTON_SELECTOR}`

const firstFocusableIn = (root: unknown, selector: string): null | unknown => {
  const container = firstRendered(root, selector)
  if (container === null) return null

  return focusablesIn(container)[0] ?? null
}

const firstTopRightControl = (root: unknown): null | unknown =>
  firstFocusableIn(root, WIDE_TOP_ACTIONS_SELECTOR) ?? firstRendered(root, HELP_BUTTON_SELECTOR)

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
    return (
      firstFocusableIn(listenScreen, WIDE_TOP_ACTIONS_SELECTOR) ??
      firstRendered(listenScreen, LISTEN_ACTIONS_SELECTOR) ??
      firstTopRightControl(root)
    )

  return firstTopRightControl(root)
}
