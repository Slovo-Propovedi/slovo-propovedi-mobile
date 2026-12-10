import { useCtx } from '@reatom/npm-react'
import { useCallback, useState } from 'react'
import {
  collectSermonPlaylists,
  myPlaylistsAtom,
  type PlaylistData,
  SermonPlaylistPicker,
} from 'entities/playlist'
import { type AudioPlayerData, type SermonData } from 'entities/sermon'
import { ReplacePlaybackDialog } from '../ui/ReplacePlaybackDialog'
import { useLinkedSermonActions } from './useLinkedSermonActions'

interface PendingChoice {
  candidates: PlaylistData[]
  sermon: SermonData
}

interface PendingReplace {
  current: AudioPlayerData
  sermon: SermonData
}

/**
 * Replace branch of the shared-link chain. A different sermon is fetched BEFORE
 * the confirmation appears, so a broken link never asks a question it cannot
 * honor. Confirmation opens the playlist picker for the fetched sermon; the
 * chosen row (or «Слушать без плейлиста») plays through the guarded chain.
 * Dismissing either dialog only clears the link param.
 * @param root0 - Flow props.
 * @param root0.clearSermonParam - Drops the link param in every terminal branch.
 * @param root0.restoreBack - Returns to the previous screen after a fresh-mount link.
 */
export const useReplaceFlow = ({
  clearSermonParam,
  restoreBack,
}: {
  clearSermonParam: () => void
  restoreBack: () => void
}) => {
  const ctx = useCtx()
  const { fetchSermon, playSermon } = useLinkedSermonActions({ clearSermonParam, restoreBack })
  const [pendingReplace, setPendingReplace] = useState<null | PendingReplace>(null)
  const [pendingChoice, setPendingChoice] = useState<null | PendingChoice>(null)

  const openDirectly = useCallback(
    async (id: string) => {
      const sermon = await fetchSermon(id)
      if (!sermon) {
        clearSermonParam()
        return
      }
      await playSermon({ sermon })
    },
    [clearSermonParam, fetchSermon, playSermon],
  )

  const requestReplace = useCallback(
    async (id: string, current: AudioPlayerData) => {
      const sermon = await fetchSermon(id)
      if (!sermon) {
        clearSermonParam()
        return
      }
      setPendingReplace({ current, sermon })
    },
    [clearSermonParam, fetchSermon],
  )

  const cancelReplace = useCallback(() => {
    setPendingReplace(null)
    clearSermonParam()
  }, [clearSermonParam])

  const closeChoice = useCallback(() => {
    setPendingChoice(null)
    clearSermonParam()
  }, [clearSermonParam])

  const confirmReplace = useCallback(() => {
    if (!pendingReplace) return

    const { sermon } = pendingReplace
    setPendingReplace(null)
    setPendingChoice({
      candidates: collectSermonPlaylists(ctx.get(myPlaylistsAtom), sermon),
      sermon,
    })
  }, [ctx, pendingReplace])

  const choose = useCallback(
    (playlist?: PlaylistData) => {
      if (!pendingChoice) return

      const { sermon } = pendingChoice
      setPendingChoice(null)
      void playSermon(playlist ? { playlist, sermon } : { sermon })
    },
    [pendingChoice, playSermon],
  )

  const dialog = pendingReplace ? (
    <ReplacePlaybackDialog
      visible
      onCancel={cancelReplace}
      onConfirm={confirmReplace}
      newSermon={pendingReplace.sermon}
      currentSermon={pendingReplace.current}
    />
  ) : null

  const picker = pendingChoice ? (
    <SermonPlaylistPicker
      visible
      onSelect={choose}
      onClose={closeChoice}
      playlists={pendingChoice.candidates}
      onSelectWithoutPlaylist={() => choose()}
    />
  ) : null

  return { dialog, openDirectly, picker, requestReplace }
}
