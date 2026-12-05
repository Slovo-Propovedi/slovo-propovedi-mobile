export const CACHED_PLAYLISTS = 'cachedPlaylistsById'

// One snapshot per opened playlist, bounded like the search caches: the map
// keeps the last N opened playlists and evicts the oldest first.
export const MAX_CACHED_PLAYLISTS = 50
