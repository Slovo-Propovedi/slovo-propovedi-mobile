import { putBoundedEntry } from 'shared/lib/cache/boundedRecord'
import { type PlaylistData } from '../playlistDataSchema'
import { type CachedPlaylists } from './cachedPlaylistsSchema'

/**
 * Inserts a playlist into the bounded snapshot map, treating object insertion
 * order as recency: the re-inserted id moves to the end and the oldest keys are
 * evicted once the map exceeds the limit.
 * @param playlists - Current snapshot map.
 * @param playlist - Snapshot to store.
 * @param maxEntries - Maximum number of kept playlists.
 * @returns A new map with the playlist as the newest entry.
 */
export const putBoundedPlaylist = (
  playlists: CachedPlaylists,
  playlist: PlaylistData,
  maxEntries: number,
): CachedPlaylists => putBoundedEntry(playlists, playlist.id, playlist, maxEntries)
