import { useAtom } from '@reatom/npm-react'
import { useCallback, useMemo, useState } from 'react'
import {
  buildHistoryMenuActions,
  useHistoryProgressMap,
  useHistorySermonIds,
} from 'entities/listening-history'
import { useTrackItemCache } from 'entities/offline-cache'
import { currentPlaylistAtom, isPlayerExpandedAtom } from 'entities/player'
import { type AudioPlayerData } from 'entities/sermon'
import { useTVMenuKey } from 'shared/lib/tv'
import { type AnchorRect } from 'shared/ui/menu'
import { inlineListRowHighlightedAtom } from '../../model/inlineListFocusAtom'

// Above the playlist page fallback (-1), below focused queue rows (default 0):
// the expanded player is the topmost layer, so its playing-sermon menu wins over
// the page menu while a highlighted queue row still wins over both.
const MENU_KEY_FALLBACK_PRIORITY = -0.5

/**
 * Context menu of the currently playing sermon in the expanded player: the same
 * row-menu wiring the queue uses (cache state, history actions, share), sourced
 * from the player model's audio. The remote MENU key opens it when the player is
 * expanded and no queue row is highlighted.
 * @param params - Playing sermon, anchor measurer and add-to-playlist handler.
 * @param params.audio - Currently playing sermon.
 * @param params.measureAnchor - Measures a trigger into a viewport anchor rect.
 * @param params.onAddToPlaylist - Opens the add-to-playlist modal.
 */
export const usePlayingSermonContextMenu = ({
  audio,
  measureAnchor,
  onAddToPlaylist,
}: {
  audio: AudioPlayerData
  measureAnchor: (onMeasured: (rect: AnchorRect) => void) => void
  onAddToPlaylist?: (sermon: AudioPlayerData) => void
}) => {
  const [isExpanded] = useAtom(isPlayerExpandedAtom)
  const [isQueueRowHighlighted] = useAtom(inlineListRowHighlightedAtom)
  const [playlist] = useAtom(currentPlaylistAtom)
  const [isMenuOpen, setMenuOpen] = useState(false)
  const [menuAnchor, setMenuAnchor] = useState<AnchorRect | null>(null)
  const cacheState = useTrackItemCache(audio.audioUrl)
  const historySermonIds = useHistorySermonIds()
  const progressMap = useHistoryProgressMap()

  const menuActions = useMemo(
    () =>
      buildHistoryMenuActions({
        inHistory: historySermonIds.has(audio.id),
        isCompleted: progressMap.get(audio.id) === 1,
        onAddToPlaylist,
        playlist: playlist ?? undefined,
        sermon: audio,
      }),
    [audio, historySermonIds, onAddToPlaylist, playlist, progressMap],
  )

  const openMenu = useCallback(() => {
    measureAnchor(rect => {
      setMenuAnchor(rect)
      setMenuOpen(true)
    })
  }, [measureAnchor])

  const closeMenu = useCallback(() => setMenuOpen(false), [])

  const handleToggleCache = async () => {
    setMenuOpen(false)
    await cacheState.toggleCache()
  }

  useTVMenuKey(isExpanded && !isQueueRowHighlighted, openMenu, {
    priority: MENU_KEY_FALLBACK_PRIORITY,
  })

  return {
    anchor: menuAnchor,
    cacheState,
    closeMenu,
    handleToggleCache,
    isMenuOpen,
    menuActions,
  }
}
