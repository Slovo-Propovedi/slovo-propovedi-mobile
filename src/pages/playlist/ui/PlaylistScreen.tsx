import { usePathname } from 'expo-router'
import { useMemo } from 'react'
import { useHistoryProgressMap, useHistorySermonIds } from 'entities/listening-history'
import { createTracksListStyles } from 'entities/track-list'
import { useScreenTransitionTracking } from 'shared/routing'
import { BlurBackdrop } from 'shared/ui'
import { useTheme } from 'shared/ui/theme'
import { getPlaylistHeaderPresentation } from '../lib/playlistHeaderPresentation'
import { useArtworkPalette } from '../lib/useArtworkPalette'
import { useCollapsingHeader } from '../lib/useCollapsingHeader'
import { usePlaylistAddToPlaylist } from '../lib/usePlaylistAddToPlaylist'
import { usePlaylistPlaybackTarget } from '../lib/usePlaylistPlaybackTarget'
import { usePlaylistPlayerState } from '../lib/usePlaylistPlayerState'
import { usePlaylistScreenSource } from '../lib/usePlaylistScreenSource'
import { usePlaylistScrollToList } from '../lib/usePlaylistScrollToList'
import { usePlaylistTrackActions } from '../lib/usePlaylistTrackActions'
import { PlaylistScreenContent } from './PlaylistScreenContent'
import { PlaylistStatusView } from './PlaylistStatusView'
import { createStyles, screenStyles } from './styles'
import { usePlaylistItemRenderer } from './usePlaylistItemRenderer'
import {
  buildTracksListData,
  type TracksListData,
  usePlaylistNavigationOptions,
} from './usePlaylistNavigationOptions'

const EMPTY_PLAYLIST = { artwork: null, description: '', id: 'default', sermons: [], title: '' }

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
  const playlist = resolvedPlaylist ?? EMPTY_PLAYLIST
  const { artwork, description, sermons: list = [], title } = playlist

  const palette = useArtworkPalette(artwork)
  const { headerIconColor, statusBarStyle } = getPlaylistHeaderPresentation(
    palette,
    isLight,
    currentTheme,
  )

  const progressMap = useHistoryProgressMap()
  const historySermonIds = useHistorySermonIds()
  const { modal, openAddAllToPlaylist, openAddToPlaylist } = usePlaylistAddToPlaylist()
  const { bindRowMenu, buildMenuActions, handlePressItem, handlePressPlayAll, renderDialog } =
    usePlaylistTrackActions(list, playlist, historySermonIds, progressMap, openAddToPlaylist)

  const { cacheTrigger, currentAudio, isPlaying } = usePlaylistPlayerState()
  const { target: playAllTarget } = usePlaylistPlaybackTarget(playlist)
  const { headerImageHeight, scrollHandler } = useCollapsingHeader()
  const { handleHeaderLayout, handleScrollToList, listRef } =
    usePlaylistScrollToList<TracksListData[number]>()

  const tracksListData = useMemo(() => buildTracksListData(list, artwork), [list, artwork])

  const renderItem = usePlaylistItemRenderer({
    bindRowMenu,
    buildMenuActions,
    cacheTrigger,
    currentAudioId: currentAudio?.id,
    handlePressItem,
    isPlaying,
    progressMap,
    textColor: palette.colors?.text,
  })

  usePlaylistNavigationOptions({
    headerIconColor,
    isLight,
    onAddAllToPlaylist: openAddAllToPlaylist,
    paletteColors: palette.colors,
    playlist,
    title,
    tracksListData,
  })

  const tracksListStyles = useMemo(() => createTracksListStyles(currentTheme), [currentTheme])
  const styles = useMemo(() => createStyles(currentTheme), [currentTheme])
  const isStatusOnly = isImportingCustomPlaylist || isLoading || notFound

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
          artwork={artwork}
          listRef={listRef}
          palette={palette}
          theme={currentTheme}
          dialog={renderDialog()}
          renderItem={renderItem}
          playlistId={playlist.id}
          description={description}
          scrollHandler={scrollHandler}
          statusBarStyle={statusBarStyle}
          tracksListData={tracksListData}
          onHeaderLayout={handleHeaderLayout}
          onScrollToList={handleScrollToList}
          headerImageHeight={headerImageHeight}
          isPlayAllDisabled={playAllTarget === null}
          listStyle={[tracksListStyles.container, screenStyles.transparentList]}
          onPressPlayAll={() => void handlePressPlayAll(playAllTarget ?? undefined)}
        />
      )}
    </BlurBackdrop>
  )
}
