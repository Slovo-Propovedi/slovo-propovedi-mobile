import { useMemo } from 'react'
import { type PlaylistData } from 'entities/playlist'
import { type PreacherPressTarget } from 'shared/routing'
import { useListenNavigation } from '../../listen/lib/useListenNavigation'
import { buildPlaylistFooterSummary } from './playlistScreenSummary'

/**
 * Footer summary of the opened playlist plus its summary-actions: the server
 * aggregates for server playlists, client computation for local playlists.
 * @param playlist - Opened playlist.
 */
export const usePlaylistFooterControls = (playlist: PlaylistData) => {
  const { navigateToPlaylistPreachers, navigateToPreacherPlaylist } = useListenNavigation()
  const summary = useMemo(() => buildPlaylistFooterSummary(playlist), [playlist])
  const onPressPreacher = (target: PreacherPressTarget) => navigateToPreacherPlaylist(target)

  return {
    onPressPreacher,
    onPressPreachersTitle: () => navigateToPlaylistPreachers(playlist),
    summary,
  }
}
