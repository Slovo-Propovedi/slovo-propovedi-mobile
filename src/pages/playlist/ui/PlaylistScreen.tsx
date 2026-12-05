import { usePathname } from 'expo-router'
import { useMemo } from 'react'
import { useHistoryProgressMap, useHistorySermonIds } from 'entities/listening-history'
import { createTracksListStyles } from 'entities/track-list'
import { useScreenTransitionTracking } from 'shared/routing'
import { BlurBackdrop } from 'shared/ui'
import { useTheme } from 'shared/ui/theme'
import { EMPTY_PLAYLIST } from '../lib/emptyPlaylist'
import {
  getPlaylistHeaderPresentation,
  getThemeHeaderPresentation,
} from '../lib/playlistHeaderPresentation'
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
import { type TracksListData, usePlaylistNavigationOptions } from './usePlaylistNavigationOptions'
import { usePlaylistSearchScreen } from './usePlaylistSearchScreen'

export const PlaylistScreen = () => {
  useScreenTransitionTracking()
  // The blur target is keyed by the CURRENT path: the screen is mounted from
  // both the listen stack and the search route, and the chrome resolves the
  // target by `usePathname()`.
  const pathname = usePathname()
  const { currentTheme, isLight } = useTheme()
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
  const { statusBarStyle } = isStatusOnly
    ? getThemeHeaderPresentation(isLight)
    : getPlaylistHeaderPresentation(palette)

  const progressMap = useHistoryProgressMap()
  const historySermonIds = useHistorySermonIds()
  const { modal, openAddAllToPlaylist, openAddToPlaylist } = usePlaylistAddToPlaylist()
  const { bindRowMenu, buildMenuActions, handlePressItem, handlePressPlayAll, renderDialog } =
    usePlaylistTrackActions(list, playlist, historySermonIds, progressMap, openAddToPlaylist)

  const { cacheTrigger, currentAudio, isPlaying } = usePlaylistPlayerState()
  const { target: playAllTarget } = usePlaylistPlaybackTarget(playlist)
  const search = usePlaylistSearchScreen(list, artwork, playlist.cover, playlist.id)
  // One cache-status sweep per screen: the hero and the header menu share it.
  const cacheStatus = usePlaylistCacheStatus(search.allTracksData, cacheTrigger)
  const { handleHeaderLayout, handleScrollToList, listRef } =
    usePlaylistScrollToList<TracksListData[number]>()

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

  usePlaylistNavigationOptions({
    cacheStatus,
    isLight,
    onAddAllToPlaylist: openAddAllToPlaylist,
    playlist,
    title,
    tracksListData: search.allTracksData,
  })

  const tracksListStyles = useMemo(() => createTracksListStyles(currentTheme), [currentTheme])
  const styles = useMemo(() => createStyles(currentTheme), [currentTheme])

  return (
    <BlurBackdrop routeKey={pathname}>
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
          blurhash={playlist.cover?.blurhash}
          onHeaderLayout={handleHeaderLayout}
          onScrollToList={handleScrollToList}
          imageWidth={playlist.cover?.imageWidth}
          imageHeight={playlist.cover?.imageHeight}
          isPlayAllDisabled={playAllTarget === null}
          listStyle={[tracksListStyles.container, screenStyles.transparentList]}
          onPressPlayAll={() => void handlePressPlayAll(playAllTarget ?? undefined)}
        />
      )}
    </BlurBackdrop>
  )
}
