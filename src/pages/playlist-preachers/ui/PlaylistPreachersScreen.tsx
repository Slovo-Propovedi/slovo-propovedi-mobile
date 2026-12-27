import { usePathname } from 'expo-router'
import { useMemo } from 'react'
import { PlaylistList, type PlaylistListItemData } from 'widgets/playlist-list'
import { BRAND_PLACEHOLDER_BLURHASH } from 'shared/brand'
import { APP_ICON_URI } from 'shared/lib/app-icon'
import { BlurBackdrop } from 'shared/ui'
import { INSET_SYNC_LATERAL_EDGES, InsetSyncView } from 'shared/ui/inset-sync'
import { useListenNavigation } from '../../listen/lib/useListenNavigation'
import { getPlaylistPreachers } from '../../playlist/lib/playlistPreachers'
import { usePlaylistScreenSource } from '../../playlist/lib/usePlaylistScreenSource'

const TITLE = 'Проповедники'
const EMPTY_MESSAGE = 'В этом плейлисте нет проповедников'

const buildTitle = (playlistTitle?: string) =>
  playlistTitle ? `${TITLE} в плейлисте ${playlistTitle}` : TITLE

// Preachers have no cover art: every row gets the branded fallback artwork and
// its matching BlurHash in the standard artwork slot (never the letter tile).
const toPreacherItem = (artist: string): PlaylistListItemData => ({
  artwork: APP_ICON_URI,
  blurhash: BRAND_PLACEHOLDER_BLURHASH,
  id: artist,
  title: artist,
})

/**
 * Preachers of one playlist: the playlist-list page design (collapsing header,
 * playlist-list rows with brand placeholders) over the playlist's preachers.
 */
export const PlaylistPreachersScreen = () => {
  const pathname = usePathname()
  const { isLoading, playlist } = usePlaylistScreenSource()
  const { navigateToPreacherPlaylist } = useListenNavigation()
  const preachers = useMemo(() => getPlaylistPreachers(playlist?.sermons ?? []), [playlist])
  const items = preachers.map(preacher => toPreacherItem(preacher.artist))

  return (
    <InsetSyncView edges={INSET_SYNC_LATERAL_EDGES}>
      <BlurBackdrop routeKey={pathname}>
        {isLoading ? (
          <PlaylistList.Skeleton />
        ) : (
          <PlaylistList
            playlists={items}
            emptyText={EMPTY_MESSAGE}
            title={buildTitle(playlist?.title)}
            onPressPlaylist={item => navigateToPreacherPlaylist(item.id)}
          />
        )}
      </BlurBackdrop>
    </InsetSyncView>
  )
}
