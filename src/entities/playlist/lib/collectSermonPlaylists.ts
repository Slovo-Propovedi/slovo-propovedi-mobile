import { type SermonData } from 'entities/sermon/@x/playlist'
import { type LocalPlaylistData } from '../localPlaylists'
import { type PlaylistData } from './playlistDataSchema'

const toPlaylistData = (local: LocalPlaylistData): PlaylistData => ({
  artwork: null,
  id: local.id,
  sermons: local.sermons,
  title: local.title,
})

const containsSermon = (playlist: LocalPlaylistData, sermonId: string): boolean =>
  playlist.sermons.some(snapshot => snapshot.id === sermonId)

/**
 * Playlist candidates for the single-sermon playback picker: the sermon's
 * server memberships first, then every local playlist (favorites included)
 * whose snapshot holds the sermon, mapped to `PlaylistData`.
 * @param myPlaylists - Local playlists from the store, favorites included.
 * @param sermon - The tapped sermon with its server playlist memberships.
 * @returns Playlists offered by the picker; empty when the sermon belongs to none.
 */
export const collectSermonPlaylists = (
  myPlaylists: LocalPlaylistData[],
  sermon: SermonData,
): PlaylistData[] => [
  ...(sermon.playlists ?? []),
  ...myPlaylists.filter(playlist => containsSermon(playlist, sermon.id)).map(toPlaylistData),
]
