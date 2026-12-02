import { StatusBar, type StatusBarStyle } from 'expo-status-bar'
import { type ReactNode, type RefObject } from 'react'
import {
  type FlatList,
  type LayoutChangeEvent,
  type ListRenderItem,
  type StyleProp,
  View,
  type ViewStyle,
} from 'react-native'
import { type useAnimatedScrollHandler } from 'react-native-reanimated'
import { FAVORITES_PLAYLIST } from 'entities/playlist'
import { INSET_SYNC_LATERAL_EDGES, InsetSyncView } from 'shared/ui/inset-sync'
import { type ThemeColors } from 'shared/ui/theme'
import { type ArtworkPaletteResult } from '../lib/useArtworkPalette'
import { PlaylistScreenHeader } from './PlaylistScreenHeader'
import { PlaylistTrackList } from './PlaylistTrackList'
import { PlaylistTrackSeparator } from './PlaylistTrackSeparator'
import { screenStyles } from './styles'
import { type TracksListData } from './usePlaylistNavigationOptions'

/**
 * Loaded playlist content: the palette-painted page with the measured hero
 * header, the track list and the screen dialogs.
 * @param props - Hero metadata, list wiring and palette-derived page colors.
 * @param props.artwork - Playlist artwork URI.
 * @param props.description - Playlist description, if any.
 * @param props.dialog - Screen confirmation dialog element.
 * @param props.headerImageHeight - Capped hero cover height.
 * @param props.isPlayAllDisabled - Whether there is no playable target.
 * @param props.listRef - Ref to the track list for scroll-to-list.
 * @param props.listStyle - Track list container style.
 * @param props.modal - Add-to-playlist modal element.
 * @param props.onHeaderLayout - Measures the header wrapper height.
 * @param props.onPressPlayAll - Starts the smart play-all target.
 * @param props.onScrollToList - Scrolls the list past the header.
 * @param props.palette - Artwork palette.
 * @param props.playlistId - Playlist id, selecting the empty-state message.
 * @param props.renderItem - Track row renderer.
 * @param props.scrollHandler - Animated scroll handler for the list.
 * @param props.statusBarStyle - Status-bar style for the palette background.
 * @param props.theme - Active theme fallback colors.
 * @param props.title - Playlist title.
 * @param props.tracksListData - Track rows shown by the list.
 */
export const PlaylistScreenContent = ({
  artwork,
  description,
  dialog,
  headerImageHeight,
  isPlayAllDisabled,
  listRef,
  listStyle,
  modal,
  onHeaderLayout,
  onPressPlayAll,
  onScrollToList,
  palette,
  playlistId,
  renderItem,
  scrollHandler,
  statusBarStyle,
  theme,
  title,
  tracksListData,
}: {
  artwork: null | string | undefined
  description?: string
  dialog: ReactNode
  headerImageHeight: number
  isPlayAllDisabled: boolean
  listRef: RefObject<FlatList<TracksListData[number]> | null>
  listStyle: StyleProp<ViewStyle>
  modal: ReactNode
  onHeaderLayout: (event: LayoutChangeEvent) => void
  onPressPlayAll: () => void
  onScrollToList: () => void
  palette: ArtworkPaletteResult
  playlistId: string
  renderItem: ListRenderItem<TracksListData[number]>
  scrollHandler: ReturnType<typeof useAnimatedScrollHandler>
  statusBarStyle: StatusBarStyle
  theme: ThemeColors
  title: string
  tracksListData: TracksListData
}) => (
  <InsetSyncView edges={INSET_SYNC_LATERAL_EDGES}>
    <View style={[screenStyles.page, { backgroundColor: palette.dominant ?? theme.background }]}>
      <StatusBar style={statusBarStyle} />
      <PlaylistTrackList
        ref={listRef}
        style={listStyle}
        data={tracksListData}
        renderItem={renderItem}
        onScroll={scrollHandler}
        ItemSeparatorComponent={PlaylistTrackSeparator}
        emptyMessage={playlistId === FAVORITES_PLAYLIST.id ? 'В избранном пока пусто' : undefined}
        headerElement={
          <PlaylistScreenHeader
            theme={theme}
            title={title}
            artwork={artwork}
            palette={palette}
            playlistTitle={title}
            description={description}
            onLayout={onHeaderLayout}
            tracksData={tracksListData}
            onPressPlayAll={onPressPlayAll}
            onScrollToList={onScrollToList}
            headerImageHeight={headerImageHeight}
            isPlayAllDisabled={isPlayAllDisabled}
          />
        }
      />
      {modal}
      {dialog}
    </View>
  </InsetSyncView>
)
