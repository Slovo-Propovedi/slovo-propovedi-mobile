import { getCachedJson } from 'shared/lib/cache'
import { type CachedPlaylists, cachedPlaylistsSchema } from './cachedPlaylistsSchema'
import { CACHED_PLAYLISTS } from './cacheKey'

/**
 * Reads the persisted per-id playlist snapshots. Untrusted storage: corrupt or
 * legacy data degrades to an empty map (the resolver then falls back to the
 * sections snapshot and the network).
 * @returns The stored map, or an empty map when absent/invalid.
 */
export const readCachedPlaylists = async (): Promise<CachedPlaylists> => {
  try {
    return (await getCachedJson(CACHED_PLAYLISTS, cachedPlaylistsSchema)) ?? {}
  } catch (error) {
    console.error('Cached playlists read failed:', error)
    return {}
  }
}
