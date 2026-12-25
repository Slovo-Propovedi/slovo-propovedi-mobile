import { useHistoryProgressMap, useHistorySermonIds } from 'entities/listening-history'
import { type PlaylistData } from 'entities/playlist'
import { EMPTY_PLAYLIST } from '../../playlist/lib/emptyPlaylist'
import { getPlaylistScreenStatusBarStyle } from '../../playlist/lib/playlistHeaderPresentation'
import { useArtworkPalette } from '../../playlist/lib/useArtworkPalette'
import { usePlaylistAddToPlaylist } from '../../playlist/lib/usePlaylistAddToPlaylist'
import { usePlaylistCacheStatus } from '../../playlist/lib/usePlaylistCacheStatus'
import { usePlaylistPlaybackTarget } from '../../playlist/lib/usePlaylistPlaybackTarget'
import { usePlaylistPlayerState } from '../../playlist/lib/usePlaylistPlayerState'
import { usePlaylistScrollToList } from '../../playlist/lib/usePlaylistScrollToList'
import { usePlaylistTrackActions } from '../../playlist/lib/usePlaylistTrackActions'
import { usePlaylistItemRenderer } from '../../playlist/ui/usePlaylistItemRenderer'
import {
  type TracksListData,
  usePlaylistHeaderChrome,
} from '../../playlist/ui/usePlaylistNavigationOptions'
import { usePlaylistSearchScreen } from '../../playlist/ui/usePlaylistSearchScreen'
import { buildPreacherPlaylistShareUrl } from './buildPreacherPlaylistShareUrl'

const buildShareUrl = (playlist: PlaylistData) => buildPreacherPlaylistShareUrl(playlist.title)

/**
 * Loaded-state wiring of the preacher playlist page: reuses the playlist
 * screen's sources, actions, search and header chrome over the virtual playlist.
 * @param resolvedPlaylist - Virtual playlist of the preacher's sermons, or
 *   undefined while it is loading or missing.
 * @param isStatusOnly - Whether the page is still rendering the status screen.
 * @param isLight - Active theme lightness for the header chrome and status bar.
 */
export const usePreacherPlaylistContent = (
  resolvedPlaylist: PlaylistData | undefined,
  isStatusOnly: boolean,
  isLight: boolean,
) => {
  const playlist = resolvedPlaylist ?? EMPTY_PLAYLIST
  const { artwork, description, sermons: list = [], title } = playlist
  const palette = useArtworkPalette(playlist.cover)
  const statusBarStyle = getPlaylistScreenStatusBarStyle(isStatusOnly, isLight, palette)
  const progressMap = useHistoryProgressMap()
  const historySermonIds = useHistorySermonIds()
  const { modal, openAddAllToPlaylist, openAddToPlaylist } = usePlaylistAddToPlaylist()
  const { bindRowMenu, buildMenuActions, handlePressItem, handlePressPlayAll, renderDialog } =
    usePlaylistTrackActions(list, playlist, historySermonIds, progressMap, openAddToPlaylist)

  const { cacheTrigger, currentAudio, isPlaying } = usePlaylistPlayerState()
  const { target: playAllTarget } = usePlaylistPlaybackTarget(playlist)
  const { handleActionFocus, handleHeaderLayout, handleScrollToList, handleSearchFocus, listRef } =
    usePlaylistScrollToList<TracksListData[number]>()
  const search = usePlaylistSearchScreen(
    list,
    artwork,
    playlist.cover,
    playlist.id,
    handleSearchFocus,
  )
  const cacheStatus = usePlaylistCacheStatus(search.allTracksData, cacheTrigger)
  const renderItem = usePlaylistItemRenderer({
    backgroundColor: palette.bottomColor,
    bindRowMenu,
    buildMenuActions,
    cacheTrigger,
    currentAudioId: currentAudio?.id,
    handlePressItem,
    isPlaying,
    progressMap,
    textColor: palette.colors.text,
  })
  const floatingHeader = usePlaylistHeaderChrome({
    buildShareUrl: resolvedPlaylist === undefined || isStatusOnly ? undefined : buildShareUrl,
    cacheStatus,
    isLight,
    onAddAllToPlaylist: openAddAllToPlaylist,
    playlist,
    title,
    tracksListData: search.allTracksData,
  })

  return {
    artwork,
    blurhash: playlist.cover?.blurhash,
    cacheStatus,
    description,
    floatingHeader,
    imageHeight: playlist.cover?.imageHeight,
    imageWidth: playlist.cover?.imageWidth,
    isPlayAllDisabled: playAllTarget === null,
    listRef,
    modal,
    onActionFocus: handleActionFocus,
    onContainerFocus: handleScrollToList,
    onHeaderLayout: handleHeaderLayout,
    onPressPlayAll: () => void handlePressPlayAll(playAllTarget ?? undefined),
    onScrollToList: handleScrollToList,
    palette,
    renderDialog,
    renderItem,
    search,
    statusBarStyle,
    title,
  }
}
