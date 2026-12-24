import { useCtx } from '@reatom/npm-react'
import { useCallback, useState } from 'react'
import { usePlaybackChoice } from 'features/playback-choice'
import {
  clearHistoryAction,
  getEntrySermon,
  type ListeningHistoryEntry,
  resolvePlaylistBySermon,
} from 'entities/listening-history'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'

const PLAYBACK_ERROR_MESSAGE = 'Не удалось воспроизвести проповедь из истории'
const PLAYBACK_ORIGIN_LABEL = 'Плейлист, в котором было прослушано'

/**
 * Actions of the player history page: the same play-from-history choice flow
 * as the history screen (resolve the full playlist first, then open the
 * chooser) and the clear-history confirmation state.
 */
export const useHistoryPageActions = () => {
  const ctx = useCtx()
  const [clearDialogVisible, setClearDialogVisible] = useState(false)
  const getFallbackPlaylist = useCallback(
    (sermon: AudioPlayerData, originPlaylist: null | PlaylistData) =>
      originPlaylist
        ? resolvePlaylistBySermon(originPlaylist.id, sermon.id, originPlaylist)
        : undefined,
    [],
  )
  const { dialog, openChoice } = usePlaybackChoice({
    errorMessage: PLAYBACK_ERROR_MESSAGE,
    getFallbackPlaylist,
    originLabel: PLAYBACK_ORIGIN_LABEL,
  })

  const handlePress = useCallback(
    async (entry: ListeningHistoryEntry) => {
      const sermon = getEntrySermon(entry)
      if (!sermon) return
      const resolved = await resolvePlaylistBySermon(
        entry.playlist.id,
        sermon.id,
        entry.playlist,
      ).catch(() => undefined)
      openChoice(sermon, resolved ?? entry.playlist)
    },
    [openChoice],
  )
  const openClearDialog = useCallback(() => setClearDialogVisible(true), [])
  const closeClearDialog = useCallback(() => setClearDialogVisible(false), [])
  const confirmClear = useCallback(() => {
    setClearDialogVisible(false)
    void clearHistoryAction(ctx)
  }, [ctx])

  return {
    clearDialogVisible,
    closeClearDialog,
    confirmClear,
    dialog,
    handlePress,
    openClearDialog,
  }
}
