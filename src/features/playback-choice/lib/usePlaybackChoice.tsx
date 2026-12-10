import { useCtx } from '@reatom/npm-react'
import { useCallback, useState } from 'react'
import { myPlaylistsAtom, type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { reportError } from 'shared/model/error-dialog'
import { PlaybackChoiceDialog } from '../ui/PlaybackChoiceDialog'
import { collectPlaybackCandidates } from './collectPlaybackCandidates'
import { usePlaybackLauncher } from './usePlaybackLauncher'

interface PlaybackChoiceOptions {
  errorMessage: string
  getFallbackPlaylist: (
    sermon: AudioPlayerData,
    originPlaylist: null | PlaylistData,
  ) => PlaylistData | Promise<PlaylistData | undefined> | undefined
  getOfflinePlaylist?: () => PlaylistData | undefined
  offlineLabel?: string
  originLabel?: string
}

interface PlaybackChoiceState {
  candidates: PlaylistData[]
  offlinePlaylist?: PlaylistData
  originPlaylistId: null | string
  sermon: AudioPlayerData
}

/**
 * Owns the "where to play" chooser: zero candidates start the fallback playlist,
 * one or more candidates open the dialog — its first row plays the sermon without
 * a playlist, the rest play inside the chosen playlist. State lives on the screen,
 * so one dialog is mounted.
 *
 * `getFallbackPlaylist` is required and may resolve asynchronously (history
 * resolves the full playlist from sections). `getOfflinePlaylist` adds the offline
 * dialog row; `offlineLabel`/`originLabel` caption the offline row and origin
 * candidate. Callbacks must be stable (`useCallback` at the call site).
 * @param root0 - Hook options.
 * @param root0.errorMessage - Message reported when playback fails.
 * @param root0.getFallbackPlaylist - Playlist played when no candidates exist.
 * @param root0.getOfflinePlaylist - Optional offline collection for the dialog.
 * @param root0.offlineLabel - Caption for the highlighted offline collection row.
 * @param root0.originLabel - Caption for the highlighted origin candidate.
 */
export const usePlaybackChoice = ({
  errorMessage,
  getFallbackPlaylist,
  getOfflinePlaylist,
  offlineLabel,
  originLabel,
}: PlaybackChoiceOptions) => {
  const ctx = useCtx()
  const { play, playWithoutPlaylist } = usePlaybackLauncher(errorMessage)
  const [state, setState] = useState<null | PlaybackChoiceState>(null)

  const startFallback = useCallback(
    async (sermon: AudioPlayerData, originPlaylist: null | PlaylistData) => {
      try {
        const fallback = await getFallbackPlaylist(sermon, originPlaylist)
        if (!fallback) return
        await play(fallback, sermon)
      } catch (error) {
        reportError(error, errorMessage)
      }
    },
    [errorMessage, getFallbackPlaylist, play],
  )

  const openChoice = useCallback(
    (sermon: AudioPlayerData, originPlaylist: null | PlaylistData = null) => {
      const candidates = collectPlaybackCandidates(ctx.get(myPlaylistsAtom), sermon, originPlaylist)

      if (candidates.length === 0) {
        void startFallback(sermon, originPlaylist)
        return
      }

      const offlinePlaylist = getOfflinePlaylist?.()
      const originPlaylistId = originLabel && originPlaylist ? originPlaylist.id : null
      setState({
        candidates,
        offlinePlaylist,
        originPlaylistId,
        sermon,
      })
    },
    [ctx, getOfflinePlaylist, originLabel, startFallback],
  )

  const select = useCallback(
    (playlist: PlaylistData) => {
      if (!state) return
      setState(null)
      void play(playlist, state.sermon)
    },
    [play, state],
  )

  const selectWithoutPlaylist = useCallback(() => {
    if (!state) return
    setState(null)
    void playWithoutPlaylist(state.sermon)
  }, [playWithoutPlaylist, state])

  const close = useCallback(() => setState(null), [])

  const dialog = state ? (
    <PlaybackChoiceDialog
      visible
      onClose={close}
      onSelect={select}
      originLabel={originLabel}
      offlineLabel={offlineLabel}
      candidates={state.candidates}
      offlinePlaylist={state.offlinePlaylist}
      originPlaylistId={state.originPlaylistId}
      onPlayWithoutPlaylist={selectWithoutPlaylist}
    />
  ) : null

  return { dialog, openChoice }
}
