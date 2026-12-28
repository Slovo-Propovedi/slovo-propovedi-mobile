import { type Ctx } from '@reatom/framework'
import { type PlaylistData } from '../playlistDataSchema'
import { cachedPlaylistsAtom } from './cachedPlaylistsAtom'
import { readCachedPlaylists } from './readCachedPlaylists'

/**
 * Synchronous lookup in the warm per-id snapshot map, without a storage read.
 *
 * Used at navigation time to hand the already-resolved playlist over before the
 * screen mounts; a cold map still resolves through `readCachedPlaylist`.
 * @param ctx - Reatom context.
 * @param playlistId - Playlist id to look up.
 * @returns The warmed snapshot, if any.
 */
export const peekCachedPlaylist = (ctx: Ctx, playlistId: string): PlaylistData | undefined =>
  ctx.get(cachedPlaylistsAtom)[playlistId]

/**
 * Resolves a single playlist snapshot by id.
 *
 * The warm atom answers a repeat open without any storage access; a cold read
 * parses the bounded map once and warms the atom.
 * @param ctx - Reatom context.
 * @param playlistId - Playlist id to look up.
 * @returns The stored snapshot, if any.
 */
export const readCachedPlaylist = async (
  ctx: Ctx,
  playlistId: string,
): Promise<PlaylistData | undefined> => {
  const warm = ctx.get(cachedPlaylistsAtom)
  if (warm[playlistId]) return warm[playlistId]

  const stored = await readCachedPlaylists()
  await ctx.schedule(() => cachedPlaylistsAtom(ctx, stored))
  return stored[playlistId]
}
