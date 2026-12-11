import { useAtom } from '@reatom/npm-react'
import {
  currentAudioAtom,
  currentPlaylistAtom,
  durationAtom,
  positionAtom,
  useGuardedTogglePlay,
  usePlayer,
  useSeekControls,
} from 'entities/player'
import { useAudioCacheState } from './useAudioCacheState'
import { useCollapseCascade } from './useCollapseCascade'
import { useFullscreenTourActions } from './useFullscreenTourActions'

export const useFullscreenHandlers = () => {
  const [audio] = useAtom(currentAudioAtom)
  const [duration] = useAtom(durationAtom)
  const [position] = useAtom(positionAtom)
  const [playlist] = useAtom(currentPlaylistAtom)
  const { seekTo } = usePlayer()
  const { togglePlay } = useGuardedTogglePlay()
  const { startSeek, stopSeek, tapSeek } = useSeekControls({ duration, position, seekTo })
  const {
    handleCollapse,
    setMenuView,
    setShowDetails,
    setShowMenu,
    setShowPlaylist,
    setShowSoundSettings,
    showDetails,
    showMenu,
    showPlaylist,
    showSoundSettings,
  } = useCollapseCascade()

  useFullscreenTourActions({ setMenuView, setShowDetails, setShowMenu, setShowSoundSettings })

  const { handleToggleCache, isCached, isQueued, visualState } = useAudioCacheState(audio?.audioUrl)

  // Opening the queue over the «Подробнее» overlay would leave a half-covered
  // list; closing the top layer mirrors the collapse cascade's layer order.
  const handleOpenPlaylist = () => {
    setShowDetails(false)
    setShowPlaylist(true)
  }

  return {
    audio,
    duration,
    handleCollapse,
    handleOpenPlaylist,
    handleToggleCache,
    handleTogglePlay: togglePlay,
    isCached,
    isQueued,
    playlist,
    position,
    seekTo,
    setShowDetails,
    setShowMenu,
    setShowPlaylist,
    setShowSoundSettings,
    showDetails,
    showMenu,
    showPlaylist,
    showSoundSettings,
    startSeek,
    stopSeek,
    tapSeek,
    visualState,
  }
}

export type FullscreenHandlers = ReturnType<typeof useFullscreenHandlers>
