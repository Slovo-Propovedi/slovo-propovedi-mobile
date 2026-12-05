import { type Ctx } from '@reatom/framework'
import { setCachedJson } from 'shared/lib/cache'
import { type PlaylistData } from '../playlistDataSchema'
import { putBoundedPlaylist } from './boundedPlaylistMap'
import { cachedPlaylistsAtom } from './cachedPlaylistsAtom'
import { CACHED_PLAYLISTS, MAX_CACHED_PLAYLISTS } from './cacheKey'
import { readCachedPlaylists } from './readCachedPlaylists'

// Writes are serialized: two playlists resolved back-to-back must not clobber
// each other's read-modify-write of the shared map.
let writeChain: Promise<void> = Promise.resolve()

/**
 * Persists a playlist snapshot and warms the in-memory map.
 *
 * Used on every successful network resolution, so a section-less playlist opens
 * instantly the next time. The write is best-effort: a storage failure only
 * logs and never blocks rendering.
 * @param ctx - Reatom context (warms the shared atom).
 * @param playlist - Playlist snapshot to store.
 */
export const writeCachedPlaylist = (ctx: Ctx, playlist: PlaylistData): Promise<void> => {
  const run = writeChain.then(async () => {
    const stored = await readCachedPlaylists()
    const next = putBoundedPlaylist(stored, playlist, MAX_CACHED_PLAYLISTS)
    await setCachedJson(CACHED_PLAYLISTS, next)
    await ctx.schedule(() => cachedPlaylistsAtom(ctx, next))
  })

  writeChain = run.catch(error => console.error('Cached playlist write failed:', error))

  return writeChain
}
