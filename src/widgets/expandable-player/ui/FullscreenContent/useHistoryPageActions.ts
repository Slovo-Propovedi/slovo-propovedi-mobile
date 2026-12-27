import { useCtx } from '@reatom/npm-react'
import { useCallback, useState } from 'react'
import { usePlaybackChoice } from 'features/playback-choice'
import {
  clearHistoryAction,
  getEntrySermon,
  HISTORY_PLAYBACK_ERROR_MESSAGE,
  HISTORY_PLAYBACK_ORIGIN_LABEL,
  type ListeningHistoryEntry,
  resolveEntryFallbackPlaylist,
} from 'entities/listening-history'

/**
 * Actions of the player history page: the same play-from-history choice flow
 * as the history screen (resolve the full playlist first, then open the
 * chooser) and the clear-history confirmation state.
 */
export const useHistoryPageActions = () => {
  const ctx = useCtx()
  const [clearDialogVisible, setClearDialogVisible] = useState(false)
  const { dialog, openChoice } = usePlaybackChoice({
    errorMessage: HISTORY_PLAYBACK_ERROR_MESSAGE,
    getFallbackPlaylist: resolveEntryFallbackPlaylist,
    originLabel: HISTORY_PLAYBACK_ORIGIN_LABEL,
  })

  const handlePress = useCallback(
    async (entry: ListeningHistoryEntry) => {
      const sermon = getEntrySermon(entry)
      if (!sermon) return
      const resolved = await resolveEntryFallbackPlaylist(sermon, entry.playlist).catch(
        () => undefined,
      )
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
