import { useAction } from '@reatom/npm-react'
import { useRouter } from 'expo-router'
import { type PlaylistData, rememberPlaylistHandoff } from 'entities/playlist'
import { useNavigationGuard } from 'shared/routing'

export const useListenNavigation = () => {
  const router = useRouter()
  const runGuarded = useNavigationGuard()
  const rememberHandoff = useAction(rememberPlaylistHandoff)

  const navigateToPlaylist = (playlist: PlaylistData) => {
    runGuarded(() => {
      // The caller already holds the playlist; hand it to the detail screen so
      // content renders on the first frame instead of resolving the id again.
      void rememberHandoff(playlist)
      router.push({
        params: { playlist: playlist.id },
        pathname: '/listen/playlist',
      })
    })
  }

  const navigateToPlaylistList = (sectionId: string) => {
    runGuarded(() => {
      router.push({
        params: { sectionId },
        pathname: '/listen/playlist-list',
      })
    })
  }

  const navigateToPlaylistPreachers = (playlistId: string) => {
    runGuarded(() => {
      router.push({
        params: { playlist: playlistId },
        pathname: '/listen/playlist-preachers',
      })
    })
  }

  const navigateToPreacherPlaylist = (artist: string) => {
    runGuarded(() => {
      router.push({
        params: { artist },
        pathname: '/listen/preacher-playlist',
      })
    })
  }

  const navigateToMyPlaylists = () => {
    runGuarded(() => {
      router.push({ pathname: '/listen/my-playlists' })
    })
  }

  return {
    navigateToMyPlaylists,
    navigateToPlaylist,
    navigateToPlaylistList,
    navigateToPlaylistPreachers,
    navigateToPreacherPlaylist,
  }
}
