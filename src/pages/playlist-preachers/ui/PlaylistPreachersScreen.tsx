import { usePathname } from 'expo-router'
import { useMemo } from 'react'
import { PlaylistList, type PlaylistListItemData } from 'widgets/playlist-list'
import { BRAND_PLACEHOLDER_BLURHASH } from 'shared/brand'
import { APP_ICON_URI } from 'shared/lib/app-icon'
import { BlurBackdrop } from 'shared/ui'
import { INSET_SYNC_LATERAL_EDGES, InsetSyncView } from 'shared/ui/inset-sync'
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

// A row shows the preacher avatar when the server set one; otherwise it gets
// the branded fallback artwork and its matching BlurHash in the standard
// artwork slot (never the letter tile).
const toPreacherItem = ({ avatar, id, name }: SummaryPreacher): PlaylistListItemData => {
  const hasAvatar = avatar != null

  return {
    artwork: hasAvatar ? avatar : APP_ICON_URI,
    blurhash: hasAvatar ? undefined : BRAND_PLACEHOLDER_BLURHASH,
    id: id ?? name,
    title: name,
  }
}

/**
 * Preachers of one playlist: the playlist-list page design (collapsing header,
 * playlist-list rows with brand placeholders) over the playlist's preachers.
 */
export const PlaylistPreachersScreen = () => {
  const pathname = usePathname()
  const { isLoading, playlist } = usePlaylistScreenSource()
  const { navigateToPreacherPlaylist } = useListenNavigation()
  const preachers = useMemo(
    () => (playlist ? buildPlaylistFooterSummary(playlist).preachers : []),
    [playlist],
  )
  const items = preachers.map(toPreacherItem)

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
