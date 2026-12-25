import { usePathname } from 'expo-router'
import { useMemo } from 'react'
import { useHistoryProgressMap, useHistorySermonIds } from 'entities/listening-history'
import { useScreenTransitionTracking } from 'shared/routing'
import { BlurBackdrop, FocusRingSurfaceProvider } from 'shared/ui'
import { useTheme } from 'shared/ui/theme'
import { useListenNavigation } from '../../listen/lib/useListenNavigation'
import { EMPTY_PLAYLIST } from '../lib/emptyPlaylist'
import { getPlaylistScreenStatusBarStyle } from '../lib/playlistHeaderPresentation'
import { useArtworkPalette } from '../lib/useArtworkPalette'
import { usePlaylistAddToPlaylist } from '../lib/usePlaylistAddToPlaylist'
import { usePlaylistCacheStatus } from '../lib/usePlaylistCacheStatus'
import { usePlaylistPlaybackTarget } from '../lib/usePlaylistPlaybackTarget'
import { usePlaylistPlayerState } from '../lib/usePlaylistPlayerState'
import { usePlaylistScreenSource } from '../lib/usePlaylistScreenSource'
import { usePlaylistScrollToList } from '../lib/usePlaylistScrollToList'
import { usePlaylistTrackActions } from '../lib/usePlaylistTrackActions'
import { PlaylistScreenContent } from './PlaylistScreenContent'
import { PlaylistStatusView } from './PlaylistStatusView'
import { createStyles, screenStyles } from './styles'
import { usePlaylistItemRenderer } from './usePlaylistItemRenderer'
import { type TracksListData, usePlaylistHeaderChrome } from './usePlaylistNavigationOptions'
import { usePlaylistSearchScreen } from './usePlaylistSearchScreen'

export const PlaylistScreen = () => {
  useScreenTransitionTracking()
  // The blur target is keyed by the CURRENT path: the screen is mounted from
  // both the listen stack and the search route; `usePathname()` resolves it.
  const pathname = usePathname()
  const { currentTheme, isLight } = useTheme()
  const { navigateToPlaylistPreachers, navigateToPreacherPlaylist } = useListenNavigation()
  const {
    isImportingCustomPlaylist,
    isLoading,
    notFound,
    playlist: resolvedPlaylist,
  } = usePlaylistScreenSource()
  const isStatusOnly = isImportingCustomPlaylist || isLoading || notFound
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

  return (
    <BlurBackdrop routeKey={pathname}>
      <FocusRingSurfaceProvider backgroundColor={isStatusOnly ? undefined : palette.bottomColor}>
        {isStatusOnly ? (
          <PlaylistStatusView
            styles={styles}
            theme={currentTheme}
            statusBarStyle={statusBarStyle}
            notFound={!isImportingCustomPlaylist && notFound}
          />
        ) : (
          <PlaylistScreenContent
            modal={modal}
            title={title}
            search={search}
            artwork={artwork}
            listRef={listRef}
            palette={palette}
            theme={currentTheme}
            dialog={renderDialog()}
            renderItem={renderItem}
            cacheStatus={cacheStatus}
            description={description}
            statusBarStyle={statusBarStyle}
            onActionFocus={handleActionFocus}
            blurhash={playlist.cover?.blurhash}
            onHeaderLayout={handleHeaderLayout}
            onScrollToList={handleScrollToList}
            onContainerFocus={handleScrollToList}
            imageWidth={playlist.cover?.imageWidth}
            listStyle={screenStyles.transparentList}
            imageHeight={playlist.cover?.imageHeight}
            isPlayAllDisabled={playAllTarget === null}
            onPressPreacher={navigateToPreacherPlaylist}
            onPressPreachersTitle={() => navigateToPlaylistPreachers(playlist.id)}
            onPressPlayAll={() => void handlePressPlayAll(playAllTarget ?? undefined)}
          />
        )}
        {floatingHeader}
      </FocusRingSurfaceProvider>
    </BlurBackdrop>
  )
}
