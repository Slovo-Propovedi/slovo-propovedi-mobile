import { action, atom } from '@reatom/framework'
import { type PlaylistData } from './lib/playlistDataSchema'

// The caller of `navigateToPlaylist` already holds the full playlist (search
// results, listen sliders), so the detail screen can render it on the first
// frame instead of resolving the id again. The map is session-scoped and
// bounded: opening many playlists must not grow it without limit.
const MAX_HANDOFF_PLAYLISTS = 8

export const playlistHandoffAtom = atom<Record<string, PlaylistData>>({}, 'playlistHandoffAtom')

/**
 * Remembers a playlist handed over at navigation time.
 *
 * Only playlists with a known sermon list are stored: an empty list usually
 * means the caller had only a stub, and the detail screen resolves those ids
 * through the local/sections/cache chain as before.
 * @param ctx - Reatom action context.
 * @param playlist - Playlist the caller already holds in memory.
 */
export const rememberPlaylistHandoff = action((ctx, playlist: PlaylistData) => {
  if (playlist.sermons.length === 0) return

  const current = ctx.get(playlistHandoffAtom)
  if (current[playlist.id] === playlist) return

  const next = { ...current, [playlist.id]: playlist }
  const keys = Object.keys(next)
  for (const key of keys.slice(0, Math.max(0, keys.length - MAX_HANDOFF_PLAYLISTS)))
    delete next[key]

  playlistHandoffAtom(ctx, next)
}, 'rememberPlaylistHandoff')
