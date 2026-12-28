import { type PlaylistData } from 'entities/playlist'
import { getPlaylistPreachers } from './playlistPreachers'
import { computePlaylistSummary } from './playlistSummary'

export interface FooterSummary {
  count: number
  preachers: Array<{ id?: string; name: string }>
  totalDurationSeconds: null | number
}

export type PreacherPressTarget = { artist: string } | { preacher: string }

const EMPTY_SUMMARY: FooterSummary = { count: 0, preachers: [], totalDurationSeconds: null }

const hasServerAggregates = (playlist: PlaylistData) =>
  playlist.durationSeconds !== undefined || playlist.preachers !== undefined

/**
 * Footer summary of a playlist: server playlists use the server aggregates
 * (`durationSeconds`, `preachers`), local playlists and legacy caches without
 * them fall back to the client computation over sermon artist strings.
 * @param playlist - Opened playlist.
 */
export const buildPlaylistFooterSummary = (playlist: PlaylistData): FooterSummary => {
  if (playlist.sermons.length === 0) return EMPTY_SUMMARY

  if (hasServerAggregates(playlist))
    return {
      count: playlist.sermons.length,
      preachers: (playlist.preachers ?? []).map(({ id, name }) => ({ id, name })),
      totalDurationSeconds: playlist.durationSeconds ?? null,
    }

  const { count, totalDurationSeconds } = computePlaylistSummary(playlist.sermons)
  const preachers = getPlaylistPreachers(playlist.sermons).map(({ artist }) => ({ name: artist }))

  return { count, preachers, totalDurationSeconds }
}
