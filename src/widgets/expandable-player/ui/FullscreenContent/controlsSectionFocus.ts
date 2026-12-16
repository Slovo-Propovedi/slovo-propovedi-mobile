import { type DpadFocusTarget } from 'shared/lib/tv'
import { type FullscreenControlsFocus } from './fullscreenControlsFocus.types'

interface ControlsSectionFocus {
  actionFocus?: {
    menu?: DpadFocusTarget
    playlist?: DpadFocusTarget
    repeat?: DpadFocusTarget
  }
  controlFocus?: {
    next?: DpadFocusTarget
    play?: DpadFocusTarget
    prev?: DpadFocusTarget
  }
  favoriteFocus?: {
    addToPlaylist?: DpadFocusTarget
    favorite?: DpadFocusTarget
  }
}

/**
 * Picks the strict vertical focus chain props for the three control groups.
 * @param chain - Fullscreen controls focus chain, when active on TV.
 * @returns Focus target groups for favorites, transport and actions rows.
 */
export const getControlsSectionFocus = (chain?: FullscreenControlsFocus): ControlsSectionFocus => {
  if (chain === undefined) return {}

  return {
    actionFocus: { menu: chain.menu, playlist: chain.playlist, repeat: chain.repeat },
    controlFocus: { next: chain.next, play: chain.play, prev: chain.prev },
    favoriteFocus: { addToPlaylist: chain.addToPlaylist, favorite: chain.favorite },
  }
}
