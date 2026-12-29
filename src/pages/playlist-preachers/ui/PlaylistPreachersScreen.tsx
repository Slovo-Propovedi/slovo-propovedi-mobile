import { usePathname } from 'expo-router'
import { useMemo } from 'react'
import { PlaylistList, type PlaylistListItemData } from 'widgets/playlist-list'
import { getListItemCardArtworkSize } from 'entities/list-item'
import { getPreacherInitials } from 'entities/sermon'
import { AvatarArtwork, BlurBackdrop } from 'shared/ui'
import { INSET_SYNC_LATERAL_EDGES, InsetSyncView } from 'shared/ui/inset-sync'
import { useLayoutBaseWidth } from 'shared/ui/layout'
import { useListenNavigation } from '../../listen/lib/useListenNavigation'
import {
  buildPlaylistFooterSummary,
  type FooterSummary,
} from '../../playlist/lib/playlistScreenSummary'
import { usePlaylistScreenSource } from '../../playlist/lib/usePlaylistScreenSource'

const TITLE = 'Проповедники'
const EMPTY_MESSAGE = 'В этом плейлисте нет проповедников'

type SummaryPreacher = FooterSummary['preachers'][number]

const buildTitle = (playlistTitle?: string) =>
  playlistTitle ? `${TITLE} в плейлисте ${playlistTitle}` : TITLE

// Preacher rows keep the circular avatar slot: the server avatar when set,
// otherwise the branded placeholder with the preacher's initials over it.
const toPreacherItem = (
  { avatar, id, name }: SummaryPreacher,
  artworkSize: number,
): PlaylistListItemData => {
  const hasAvatar = avatar != null

  return {
    artworkNode: (
      <AvatarArtwork
        size={artworkSize}
        borderRadius={artworkSize / 2}
        uri={hasAvatar ? avatar : null}
        label={hasAvatar ? undefined : getPreacherInitials(name)}
      />
    ),
    id: id ?? name,
    title: name,
  }
}

/**
 * Preachers of one playlist: the playlist-list page design (collapsing header,
 * playlist-list rows with circular avatars) over the playlist's preachers.
 */
export const PlaylistPreachersScreen = () => {
  const pathname = usePathname()
  const baseWidth = useLayoutBaseWidth()
  const { isLoading, playlist } = usePlaylistScreenSource()
  const { navigateToPreacherPlaylist } = useListenNavigation()
  const preachers = useMemo(
    () => (playlist ? buildPlaylistFooterSummary(playlist).preachers : []),
    [playlist],
  )
  const artworkSize = getListItemCardArtworkSize(baseWidth)
  const items = preachers.map(preacher => toPreacherItem(preacher, artworkSize))

  const handlePressPreacher = (item: PlaylistListItemData) => {
    const preacher = preachers.find(candidate => (candidate.id ?? candidate.name) === item.id)
    if (preacher === undefined) return

    const { avatar, id, name } = preacher
    navigateToPreacherPlaylist(
      id !== undefined ? { identity: { avatar, id, name }, preacher: id } : { artist: name },
    )
  }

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
            onPressPlaylist={handlePressPreacher}
          />
        )}
      </BlurBackdrop>
    </InsetSyncView>
  )
}
