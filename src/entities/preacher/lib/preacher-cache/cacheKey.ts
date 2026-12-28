// Per-preacher sermon snapshots: last N opened preachers, oldest evicted first.
export const CACHED_PREACHER_SERMONS = 'cachedPreacherSermonsById'
export const MAX_CACHED_PREACHER_SERMONS = 50

// Normalized artist name -> resolved preacher identity.
export const CACHED_PREACHER_IDENTITIES = 'cachedPreacherIdentities'
export const MAX_CACHED_PREACHER_IDENTITIES = 50

// A cache hit skips the artist search request entirely, so a TTL keeps a renamed
// or deleted preacher from resolving to a stale identity forever.
export const PREACHER_IDENTITY_TTL_MS = 30 * 24 * 60 * 60 * 1000
