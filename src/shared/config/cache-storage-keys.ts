export const CACHED_SERMON_SEARCH = 'cachedSermonSearch'
export const CACHED_SERMON_SEARCH_INDEX = `${CACHED_SERMON_SEARCH}:index`
export const CACHED_PLAYLIST_SEARCH = 'cachedPlaylistSearch'
export const CACHED_PLAYLIST_SEARCH_INDEX = `${CACHED_PLAYLIST_SEARCH}:index`
export const CACHED_DISTINCT_VALUES = 'cachedDistinctValues'

// Dominant-color cache keyed by artwork URI (playlist screen palette). It is a
// derived cache, not user data: it is not part of the settings backup.
export const ARTWORK_PALETTE_CACHE = 'artworkPaletteCache'
