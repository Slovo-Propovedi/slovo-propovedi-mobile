import { type Ctx } from '@reatom/framework'
import { useAction, useCtx } from '@reatom/npm-react'
import { usePathname, useRouter } from 'expo-router'
import {
  peekCachedPlaylist,
  type PlaylistData,
  playlistHandoffAtom,
  rememberPlaylistHandoff,
} from 'entities/playlist'
import { rememberPreacherHandoff } from 'entities/preacher'
import { dynamicSectionsAtom } from 'entities/section'
import { type PreacherPressTarget, useNavigationGuard } from 'shared/routing'

// Callers that only pass the id have already resolved the full playlist into
// one of the in-memory tiers. Hand the same tier snapshot over so the preachers
// page paints on its first frame.
const findPlaylistToHandOff = (ctx: Ctx, playlistId: string): PlaylistData | undefined => {
  if (ctx.get(playlistHandoffAtom)[playlistId]) return undefined

  const fromSections = ctx
    .get(dynamicSectionsAtom)
    .flatMap(section => section.playlists ?? [])
    .find(playlist => playlist.id === playlistId)

  return fromSections ?? peekCachedPlaylist(ctx, playlistId)
}

export const useListenNavigation = () => {
  const ctx = useCtx()
  const router = useRouter()
  const currentPathname = usePathname()
  const runGuarded = useNavigationGuard()
  const rememberHandoff = useAction(rememberPlaylistHandoff)
  const rememberPreacher = useAction(rememberPreacherHandoff)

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

  const navigateToPlaylistPreachers = (playlist: PlaylistData | string) => {
    const playlistId = typeof playlist === 'string' ? playlist : playlist.id
    const knownPlaylist =
      typeof playlist === 'string' ? findPlaylistToHandOff(ctx, playlistId) : playlist
    const targetPathname = currentPathname.startsWith('/search')
      ? '/search/playlist-preachers'
      : '/listen/playlist-preachers'

    runGuarded(() => {
      if (knownPlaylist) void rememberHandoff(knownPlaylist)
      router.push({
        params: { playlist: playlistId },
        pathname: targetPathname,
      })
    })
  }

  const navigateToPreacherPlaylist = (target: PreacherPressTarget) => {
    runGuarded(() => {
      if (target.identity) void rememberPreacher(target.identity)
      router.push({
        params: 'preacher' in target ? { preacher: target.preacher } : { artist: target.artist },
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
