import { useCallback } from 'react'
import { usePlayNewSermon } from 'entities/player'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { reportError } from 'shared/model/error-dialog'

/**
 * Playback starters of the chooser. Both report failures through `reportError`
 * with the screen-owned message instead of throwing into the row handler.
 * @param errorMessage - Message reported when playback fails.
 */
export const usePlaybackLauncher = (errorMessage: string) => {
  const playNewSermon = usePlayNewSermon()

  const play = useCallback(
    async (playlist: PlaylistData, sermon: AudioPlayerData) => {
      try {
        await playNewSermon({ playlist, sermon })
      } catch (error) {
        reportError(error, errorMessage)
      }
    },
    [errorMessage, playNewSermon],
  )

  const playWithoutPlaylist = useCallback(
    async (sermon: AudioPlayerData) => {
      try {
        await playNewSermon({ sermon })
      } catch (error) {
        reportError(error, errorMessage)
      }
    },
    [errorMessage, playNewSermon],
  )

  return { play, playWithoutPlaylist }
}
