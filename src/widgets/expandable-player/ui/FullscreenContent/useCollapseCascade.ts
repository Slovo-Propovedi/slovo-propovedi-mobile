import { useAction, useAtom } from '@reatom/npm-react'
import { isDpadNavigationPlatform } from 'shared/lib/tv'
import { exitInlineListFocus, inlineListFocusEnteredAtom } from '../../model/inlineListFocusAtom'
import { playerMenuViewAtom } from '../../model/playerMenuViewAtom'
import { showDetailsAtom } from '../../model/showDetailsAtom'
import { showMenuAtom } from '../../model/showMenuAtom'
import { showPlaylistAtom } from '../../model/showPlaylistAtom'
import { showSoundSettingsAtom } from '../../model/showSoundSettingsAtom'

interface UseCollapseCascadeResult {
  handleCollapse: (onClose: () => void) => void
  menuView: 'main' | 'speed'
  setMenuView: (value: 'main' | 'speed') => void
  setShowDetails: (value: boolean) => void
  setShowMenu: (value: boolean) => void
  setShowPlaylist: (value: boolean) => void
  setShowSoundSettings: (value: boolean) => void
  showDetails: boolean
  showMenu: boolean
  showPlaylist: boolean
  showSoundSettings: boolean
}

/**
 * Collapse/Escape cascade for the fullscreen player layers, topmost first —
 * mirrors the hardware-back layer order (details → menu → sound settings →
 * inline list focus on D-pad platforms) with one layer closed per press. The
 * inline queue is NOT an Escape layer: with no overlay above, Escape closes
 * the player directly and clears the queue-open flag in the same step, so a
 * re-expanded player starts from the cover. List focus is a D-pad layer; web
 * keeps leaving the queue through its own Tab contract, and a touch phone
 * enters it only from a hardware keyboard.
 */
export const useCollapseCascade = (): UseCollapseCascadeResult => {
  const [menuView, setMenuView] = useAtom(playerMenuViewAtom)
  const [showDetails, setShowDetails] = useAtom(showDetailsAtom)
  const [showMenu, setShowMenu] = useAtom(showMenuAtom)
  const [showPlaylist, setShowPlaylist] = useAtom(showPlaylistAtom)
  const [showSoundSettings, setShowSoundSettings] = useAtom(showSoundSettingsAtom)
  const [isInlineListFocusEntered] = useAtom(inlineListFocusEnteredAtom)
  const exitInlineListFocusAction = useAction(exitInlineListFocus)

  const handleCollapse = (onClose: () => void) => {
    if (showDetails) {
      setShowDetails(false)
      return
    }
    if (showMenu) {
      setShowMenu(false)
      return
    }
    if (showSoundSettings) {
      setShowSoundSettings(false)
      return
    }
    if (isDpadNavigationPlatform() && isInlineListFocusEntered) {
      exitInlineListFocusAction()
      return
    }
    // Collapsing the player resets the queue: re-expanding must start on the
    // cover instead of inheriting a queue left open behind the collapse.
    setShowPlaylist(false)
    onClose()
  }

  return {
    handleCollapse,
    menuView,
    setMenuView,
    setShowDetails,
    setShowMenu,
    setShowPlaylist,
    setShowSoundSettings,
    showDetails,
    showMenu,
    showPlaylist,
    showSoundSettings,
  }
}
