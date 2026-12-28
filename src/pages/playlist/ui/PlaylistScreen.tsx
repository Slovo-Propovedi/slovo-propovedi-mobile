import { usePathname } from 'expo-router'
import { useMemo } from 'react'
import { useHistoryProgressMap, useHistorySermonIds } from 'entities/listening-history'
import { useScreenTransitionTracking } from 'shared/routing'
import { BlurBackdrop } from 'shared/ui'
import { useTheme } from 'shared/ui/theme'
import { EMPTY_PLAYLIST } from '../lib/emptyPlaylist'
import { getPlaylistScreenStatusBarStyle } from '../lib/playlistHeaderPresentation'
import { useArtworkPalette } from '../lib/useArtworkPalette'
import { usePlaylistAddToPlaylist } from '../lib/usePlaylistAddToPlaylist'
import { usePlaylistCacheStatus } from '../lib/usePlaylistCacheStatus'
import { usePlaylistFooterControls } from '../lib/usePlaylistFooterControls'
import { usePlaylistPlaybackTarget } from '../lib/usePlaylistPlaybackTarget'
import { usePlaylistPlayerState } from '../lib/usePlaylistPlayerState'
import { usePlaylistScreenSource } from '../lib/usePlaylistScreenSource'
import { usePlaylistScrollToList } from '../lib/usePlaylistScrollToList'
import { usePlaylistTrackActions } from '../lib/usePlaylistTrackActions'
import { PlaylistScreenBody } from './PlaylistScreenBody'
import { createStyles, screenStyles } from './styles'
import { usePlaylistItemRenderer } from './usePlaylistItemRenderer'
import { type TracksListData, usePlaylistHeaderChrome } from './usePlaylistNavigationOptions'
import { usePlaylistSearchScreen } from './usePlaylistSearchScreen'

export const PlaylistScreen = () => {
  useScreenTransitionTracking()
  // Blur target is keyed by the current path (mounted from listen and search stacks).
  const pathname = usePathname()
  const { currentTheme, isLight } = useTheme()
  const {
    isImportingCustomPlaylist,
    isLoading,
    notFound,
    playlist: resolvedPlaylist,
  } = usePlaylistScreenSource()
  const isStatusOnly = isImportingCustomPlaylist || isLoading || notFound
  const isNotFoundStatus = !isImportingCustomPlaylist && notFound
  const playlist = resolvedPlaylist ?? EMPTY_PLAYLIST
  const { artwork, description, sermons: list = [], title } = playlist
  const { onPressPreacher, onPressPreachersTitle, summary } = usePlaylistFooterControls(playlist)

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
  // One cache-status sweep per screen: the hero and the header menu share it.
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
    cacheStatus,
    isLight,
    onAddAllToPlaylist: openAddAllToPlaylist,
    playlist,
    title,
    tracksListData: search.allTracksData,
  })

  const styles = useMemo(() => createStyles(currentTheme), [currentTheme])
  const contentProps = {
    artwork,
    blurhash: playlist.cover?.blurhash,
    cacheStatus,
    description,
    dialog: renderDialog(),
    imageHeight: playlist.cover?.imageHeight,
    imageWidth: playlist.cover?.imageWidth,
    isPlayAllDisabled: playAllTarget === null,
    listRef,
    listStyle: screenStyles.transparentList,
    modal,
    onActionFocus: handleActionFocus,
    onContainerFocus: handleScrollToList,
    onHeaderLayout: handleHeaderLayout,
    onPressPlayAll: () => void handlePressPlayAll(playAllTarget ?? undefined),
    onPressPreacher,
    onPressPreachersTitle,
    onScrollToList: handleScrollToList,
    palette,
    renderItem,
    search,
    statusBarStyle,
    summary,
    theme: currentTheme,
    title,
  }

  return (
    <BlurBackdrop routeKey={pathname}>
      <PlaylistScreenBody
        styles={styles}
        theme={currentTheme}
        contentProps={contentProps}
        isStatusOnly={isStatusOnly}
        floatingHeader={floatingHeader}
        isNotFoundStatus={isNotFoundStatus}
      />
    </BlurBackdrop>
  )
}
