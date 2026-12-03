import { action, atom } from '@reatom/framework'
import { putBoundedPlaylist } from './lib/playlist-cache/boundedPlaylistMap'
import { type PlaylistData } from './lib/playlistDataSchema'

// The caller of `navigateToPlaylist` already holds the full playlist (search
// results, listen sliders), so the detail screen can render it on the first
// frame instead of resolving the id again. The map is session-scoped and
// bounded: opening many playlists must not grow it without limit. Insertion
// order is recency (the same contract as the per-id cache map), so a
// re-navigated playlist survives eviction.
const MAX_HANDOFF_PLAYLISTS = 8

export const playlistHandoffAtom = atom<Record<string, PlaylistData>>({}, 'playlistHandoffAtom')

/**
 * Remembers a playlist handed over at navigation time.
 *
 * Only playlists with a known sermon list are stored: an empty list usually
 * means the caller had only a stub, and the detail screen resolves those ids
 * through the local/sections/cache chain as before. Re-remembering an id moves
 * it to the newest position.
 * @param ctx - Reatom action context.
 * @param playlist - Playlist the caller already holds in memory.
 */
export const rememberPlaylistHandoff = action((ctx, playlist: PlaylistData) => {
  if (playlist.sermons.length === 0) return

  const next = putBoundedPlaylist(ctx.get(playlistHandoffAtom), playlist, MAX_HANDOFF_PLAYLISTS)
  playlistHandoffAtom(ctx, next)
}, 'rememberPlaylistHandoff')

/**
 * Forgets a handed-over playlist once its absence is confirmed (the local
 * playlist was deleted, or the resolution chain settled on notFound). A later
 * deep link then takes the normal local/cache/API chain instead of rendering a
 * deleted snapshot from the handoff.
 * @param ctx - Reatom action context.
 * @param playlistId - Id whose snapshot must be dropped.
 */
export const forgetPlaylistHandoff = action((ctx, playlistId: string) => {
  const current = ctx.get(playlistHandoffAtom)
  if (!(playlistId in current)) return

  const next = { ...current }
  delete next[playlistId]
  playlistHandoffAtom(ctx, next)
}, 'forgetPlaylistHandoff')
