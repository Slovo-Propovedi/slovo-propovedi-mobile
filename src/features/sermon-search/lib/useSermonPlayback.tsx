import { useAtom } from '@reatom/npm-react'
import { type ReactElement, type ReactNode, useCallback, useState } from 'react'
import { usePlayNewSermon } from 'entities/player'
import { type LocalPlaylistData, myPlaylistsAtom, type PlaylistData } from 'entities/playlist'
import { type SermonData } from 'entities/sermon'
import { SermonPlaylistPicker } from '../ui/SermonPlaylistPicker'

interface PendingChoice {
  candidates: PlaylistData[]
  sermon: SermonData
}

const toPlaylistData = (local: LocalPlaylistData): PlaylistData => ({
  artwork: null,
  id: local.id,
  sermons: local.sermons,
  title: local.title,
})

const containsSermon = (playlist: LocalPlaylistData, sermonId: string): boolean =>
  playlist.sermons.some(snapshot => snapshot.id === sermonId)

/**
 * Shared sermon-play chain for search results. The picker opens whenever the
 * tapped sermon belongs to at least one playlist — server playlists plus local
 * custom playlists, «Избранные» included. Its first row is «Слушать без
 * плейлиста» (a synthetic single-sermon context); the following rows play the
 * sermon inside the chosen playlist. A sermon in no playlist plays immediately
 * without one. Favorites is no longer the implicit default context, so a
 * favorites-only tap costs one extra tap — a deliberate product decision.
 *
 * Returns the modal element to render on the screen, mirroring
 * `useAddToPlaylistModal`, plus the picker's dismiss handler so an owner (the
 * onboarding tour) can close it.
 * @param root0 - Hook options.
 * @param root0.pickerWrapper - Page-owned wrapper around the picker dialog (baked
 * into the modal element so the tour can spotlight the picker window).
 */
export const useSermonPlayback = ({
  pickerWrapper,
}: {
  pickerWrapper?: (dialog: ReactElement) => ReactNode
} = {}) => {
  const playNewSermon = usePlayNewSermon()
  const [myPlaylists] = useAtom(myPlaylistsAtom)
  const [pending, setPending] = useState<null | PendingChoice>(null)

  const playWithoutPlaylist = useCallback(
    (sermon: SermonData) => {
      setPending(null)
      void playNewSermon({ sermon })
    },
    [playNewSermon],
  )

  const onSermonPress = useCallback(
    (sermon: SermonData) => {
      const localPlaylists = myPlaylists
        .filter(playlist => containsSermon(playlist, sermon.id))
        .map(toPlaylistData)
      const candidates = [...(sermon.playlists ?? []), ...localPlaylists]

      if (candidates.length === 0) {
        playWithoutPlaylist(sermon)
        return
      }

      setPending({ candidates, sermon })
    },
    [myPlaylists, playWithoutPlaylist],
  )

  const closePicker = useCallback(() => setPending(null), [])

  const onSelectPlaylist = useCallback(
    (playlist: PlaylistData) => {
      if (!pending) return

      setPending(null)
      void playNewSermon({ playlist, sermon: pending.sermon })
    },
    [pending, playNewSermon],
  )

  const onSelectWithoutPlaylist = useCallback(() => {
    if (!pending) return

    playWithoutPlaylist(pending.sermon)
  }, [pending, playWithoutPlaylist])

  const modal = pending ? (
    <SermonPlaylistPicker
      visible
      onClose={closePicker}
      onSelect={onSelectPlaylist}
      playlists={pending.candidates}
      containerWrapper={pickerWrapper}
      onSelectWithoutPlaylist={onSelectWithoutPlaylist}
    />
  ) : null

  return { closePicker, modal, onSermonPress }
}
