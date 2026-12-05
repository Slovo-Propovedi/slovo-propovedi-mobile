export type SearchGroup = 'playlists' | 'preachers' | 'sermons'

/**
 * Maps a results pill key to the group it selects, defaulting to sermons.
 * @param key - Results pill key.
 * @returns The matching search group.
 */
export const toSearchGroup = (key: string): SearchGroup => {
  if (key === 'playlists') return 'playlists'
  if (key === 'preachers') return 'preachers'

  return 'sermons'
}
