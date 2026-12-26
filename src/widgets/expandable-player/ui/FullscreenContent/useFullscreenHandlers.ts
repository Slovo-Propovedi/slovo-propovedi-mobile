import { atom } from '@reatom/framework'
import { useAtom, useCtx } from '@reatom/npm-react'
import { useCallback } from 'react'
import {
  currentAudioAtom,
  currentPlaylistAtom,
  durationAtom,
  positionAtom,
  useGuardedTogglePlay,
  usePlayer,
  useSeekControls,
} from 'entities/player'
import { resetQueuePagerToQueue } from '../../model/queuePagerState'
import { useAudioCacheState } from './useAudioCacheState'
import { useCollapseCascade } from './useCollapseCascade'
import { useFullscreenTourActions } from './useFullscreenTourActions'

// Static stand-in for the hidden collapsed tree: it never updates, so position
// ticks cannot re-render the pre-mounted FullscreenContent while collapsed.
// On expand the hook switches to positionAtom and that render reads the fresh
// position straight from the atom (no stale display frame).
const COLLAPSED_POSITION_ATOM = atom(0, 'collapsedPositionAtom')

export const useFullscreenHandlers = (isExpanded: boolean) => {
  const ctx = useCtx()
  const [audio] = useAtom(currentAudioAtom)
  const [duration] = useAtom(durationAtom)
  const [position] = useAtom(isExpanded ? positionAtom : COLLAPSED_POSITION_ATOM)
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

  // Opening «Подробнее» over an open queue would hide the details under the
  // list; the details overlay lives in the cover branch, so the queue collapses
  // with it. Closing details leaves the queue hidden until the user reopens it.
  const updateShowDetails = useCallback(
    (value: boolean) => {
      setShowDetails(value)
      if (!value) return

      resetQueuePagerToQueue(ctx, false)
      setShowPlaylist(false)
    },
    [ctx, setShowDetails, setShowPlaylist],
  )

  useFullscreenTourActions({
    setMenuView,
    setShowDetails: updateShowDetails,
    setShowMenu,
    setShowSoundSettings,
  })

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
    setShowDetails: updateShowDetails,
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
