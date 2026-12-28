import { type Ctx } from '@reatom/framework'
import {
  forgetPlaylistHandoff,
  type PlaylistData,
  readCachedPlaylist,
  writeCachedPlaylist,
} from 'entities/playlist'
import { resolvePlaylistFromApi } from './resolvePlaylistFromApi'
import { resolvePlaylistFromCache } from './resolvePlaylistFromCache'

export interface ResolvedPlaylist {
  playlist: PlaylistData | undefined
  tier: ResolvedTier
}

export type ResolvedTier = 'api' | 'cache-id' | 'cache' | 'sections' | null

/**
 * Runs the storage/API tiers for a playlist id that has no local, handoff or
 * sections hit. The per-id snapshot settles first and revalidates in the
 * background, while the network request starts in parallel with the per-id
 * cache read; the legacy sections snapshot is only parsed when the per-id cache
 * misses. A confirmed miss forgets the navigation handoff so a later deep link
 * cannot resurrect a deleted snapshot.
 * @param ctx - Reatom context (reads and warms the per-id cache).
 * @param playlistId - Playlist id from the route param.
 * @param onResolved - Receives each settled tier, oldest data first.
 * @param isCancelled - Stops mid-chain when the effect was torn down.
 */
export const resolvePlaylistChain = async (
  ctx: Ctx,
  playlistId: string,
  onResolved: (resolved: ResolvedPlaylist) => void,
  isCancelled: () => boolean,
): Promise<void> => {
  // The network starts together with the per-id cache read: on a cold start it
  // no longer waits behind the per-id parse and the legacy sections parse.
  const cachedPromise = readCachedPlaylist(ctx, playlistId)
  const apiPromise = resolvePlaylistFromApi(playlistId)
  const cached = await cachedPromise
  if (isCancelled()) return

  if (cached) {
    onResolved({ playlist: cached, tier: 'cache-id' })
    const fresh = await apiPromise
    if (isCancelled()) return
    if (!fresh) {
      forgetPlaylistHandoff(ctx, playlistId)
      return
    }
    void writeCachedPlaylist(ctx, fresh)
    onResolved({ playlist: fresh, tier: 'api' })
    return
  }

  // Legacy sections only matter when the per-id snapshot misses, so the whole
  // sections parse stays off the per-id hit path.
  const legacyCached = await resolvePlaylistFromCache(playlistId)
  if (isCancelled()) return
  if (legacyCached) {
    onResolved({ playlist: legacyCached, tier: 'cache' })
    return
  }

  const apiPlaylist = await apiPromise
  if (isCancelled()) return
  if (apiPlaylist) void writeCachedPlaylist(ctx, apiPlaylist)
  else forgetPlaylistHandoff(ctx, playlistId)
  onResolved({ playlist: apiPlaylist, tier: 'api' })
}
