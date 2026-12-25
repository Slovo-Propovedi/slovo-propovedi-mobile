import { useAction, useAtom, useCtx } from '@reatom/npm-react'
import { isDpadNavigationPlatform } from 'shared/lib/tv'
import { exitInlineListFocus, inlineListFocusEnteredAtom } from '../../model/inlineListFocusAtom'
import { playerMenuViewAtom } from '../../model/playerMenuViewAtom'
import { queuePagerPageAtom, resetQueuePagerToQueue } from '../../model/queuePagerState'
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
 * Collapse/Escape cascade for the fullscreen player layers, topmost first in
 * reverse visual order, one layer closed per press: menu popover and sound
 * sheet float above the middle content, the about overlay sits above the
 * queue content mode, and the D-pad list focus sits inside the queue:
 * menu → sound settings → about → inline list focus (D-pad) → history page →
 * queue → player.
 * The inline queue IS an Escape layer: with it open Escape closes only the
 * queue and keeps the player open; the next Escape continues down to the
 * player. Opening «Подробнее» clears the queue flag first, so closing about
 * never brings the queue back. Web keeps leaving the queue through its own
 * Tab contract, and a touch phone enters list focus only from a hardware
 * keyboard.
 */
export const useCollapseCascade = (): UseCollapseCascadeResult => {
  const ctx = useCtx()
  const [menuView, setMenuView] = useAtom(playerMenuViewAtom)
  const [showDetails, setShowDetails] = useAtom(showDetailsAtom)
  const [showMenu, setShowMenu] = useAtom(showMenuAtom)
  const [showPlaylist, setShowPlaylist] = useAtom(showPlaylistAtom)
  const [pagerPage] = useAtom(queuePagerPageAtom)
  const [showSoundSettings, setShowSoundSettings] = useAtom(showSoundSettingsAtom)
  const [isInlineListFocusEntered] = useAtom(inlineListFocusEnteredAtom)
  const exitInlineListFocusAction = useAction(exitInlineListFocus)

  const handleCollapse = (onClose: () => void) => {
    if (showMenu) {
      setShowMenu(false)
      return
    }
    if (showSoundSettings) {
      setShowSoundSettings(false)
      return
    }
    if (showDetails) {
      setShowDetails(false)
      return
    }
    if (isDpadNavigationPlatform() && isInlineListFocusEntered) {
      exitInlineListFocusAction()
      return
    }
    if (showPlaylist && pagerPage === 'history') {
      resetQueuePagerToQueue(ctx, true)
      return
    }
    if (showPlaylist) {
      resetQueuePagerToQueue(ctx, false)
      setShowPlaylist(false)
      return
    }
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
