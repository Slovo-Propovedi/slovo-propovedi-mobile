import { useMemo } from 'react'
import { type PlaylistData } from 'entities/playlist'
import { useListenNavigation } from '../../listen/lib/useListenNavigation'
import { buildPlaylistFooterSummary, type PreacherPressTarget } from './playlistScreenSummary'

/**
 * Footer summary of the opened playlist plus its summary-actions: the server
 * aggregates for server playlists, client computation for local playlists.
 * @param playlist - Opened playlist.
 */
export const usePlaylistFooterControls = (playlist: PlaylistData) => {
  const { navigateToPlaylistPreachers, navigateToPreacherPlaylist } = useListenNavigation()
  const summary = useMemo(() => buildPlaylistFooterSummary(playlist), [playlist])
  // T010: navigateToPreacherPlaylist will accept { preacher } | { artist };
  // until then the uuid rides its single string argument.
  const onPressPreacher = (target: PreacherPressTarget) =>
    navigateToPreacherPlaylist('artist' in target ? target.artist : target.preacher)

  return {
    onPressPreacher,
    onPressPreachersTitle: () => navigateToPlaylistPreachers(playlist),
    summary,
  }
}
