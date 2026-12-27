import { type DpadFocusTarget } from 'shared/lib/tv'
import { type FullscreenControlsFocus } from './fullscreenControlsFocus.types'

interface ControlsSectionFocus {
  actionFocus?: {
    menu?: DpadFocusTarget
    playlist?: DpadFocusTarget
    repeat?: DpadFocusTarget
  }
  favoriteFocus?: {
    addToPlaylist?: DpadFocusTarget
    favorite?: DpadFocusTarget
  }
}

/**
 * Picks the strict vertical focus chain props for the fullscreen action groups.
 * The transport trio's chain targets are consumed by the persistent transport.
 * @param chain - Fullscreen controls focus chain, when active on TV.
 * @returns Focus target groups for favorites and actions rows.
 */
export const getControlsSectionFocus = (chain?: FullscreenControlsFocus): ControlsSectionFocus => {
  if (chain === undefined) return {}

  return {
    actionFocus: { menu: chain.menu, playlist: chain.playlist, repeat: chain.repeat },
    favoriteFocus: { addToPlaylist: chain.addToPlaylist, favorite: chain.favorite },
  }
}
