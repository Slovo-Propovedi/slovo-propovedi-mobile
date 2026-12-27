import { useAtom } from '@reatom/npm-react'
import { showDetailsAtom } from '../../model/showDetailsAtom'
import { showMenuAtom } from '../../model/showMenuAtom'
import { showPlaylistAtom } from '../../model/showPlaylistAtom'
import { showSoundSettingsAtom } from '../../model/showSoundSettingsAtom'

/**
 * Whether any fullscreen overlay (details, menu, inline queue, sound settings)
 * is open — the TV focus claim stays spent while one owns the surface.
 */
export const useFullscreenOverlayOpen = (): boolean => {
  const [showDetails] = useAtom(showDetailsAtom)
  const [showMenu] = useAtom(showMenuAtom)
  const [showPlaylist] = useAtom(showPlaylistAtom)
  const [showSoundSettings] = useAtom(showSoundSettingsAtom)

  return showDetails || showMenu || showPlaylist || showSoundSettings
}
