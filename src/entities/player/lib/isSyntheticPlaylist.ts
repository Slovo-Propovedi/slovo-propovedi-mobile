import { type PlaylistData } from 'entities/playlist/@x/player'

/**
 * Detects a synthetic single-sermon playlist (`buildManualPlaylist`): its id is
 * the sermon id and it queues exactly that sermon. Such a playlist is a
 * playback context shim, not a real playlist, so «Открыть плейлист» makes no
 * sense for it. Mirrors `isSyntheticOrigin` in
 * features/playback-choice/lib/collectPlaybackCandidates.
 * @param playlist - Playlist context, if any.
 * @param sermonId - Id of the sermon currently playing.
 * @returns `true` when the playlist is the synthetic single-sermon shim.
 */
export const isSyntheticPlaylist = (playlist: null | PlaylistData, sermonId: string): boolean =>
  playlist !== null &&
  playlist.id === sermonId &&
  playlist.sermons.length === 1 &&
  playlist.sermons[0].id === sermonId
