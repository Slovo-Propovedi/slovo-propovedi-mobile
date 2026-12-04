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
import { SLIDER_REST_INSET } from 'shared/ui'
import { INSET_SYNC_LATERAL_EDGES, InsetSyncView } from 'shared/ui/inset-sync'
import { type ThemeColors } from 'shared/ui/theme'
import { type ArtworkPaletteResult } from '../lib/useArtworkPalette'
import { type PlaylistCacheStatus } from '../lib/usePlaylistCacheStatus'
import { PlaylistBackground } from './PlaylistBackground'
import { PlaylistScreenHeader } from './PlaylistScreenHeader'
import { PlaylistTrackList } from './PlaylistTrackList'
import { screenStyles } from './styles'
import { type TracksListData } from './usePlaylistNavigationOptions'
import { type PlaylistSearchScreenState } from './usePlaylistSearchScreen'

/**
 * Loaded playlist content: the palette-painted page with the measured hero
 * header, the track list, the in-page search pill and the screen dialogs.
 * @param props - Hero metadata, list wiring and palette-derived page colors.
 * @param props.artwork - Playlist artwork URI.
 * @param props.blurhash - Playlist cover BlurHash shown while the artwork loads.
 * @param props.cacheStatus - Shared cache-status snapshot for the hero tracks.
 * @param props.description - Playlist description, if any.
 * @param props.dialog - Screen confirmation dialog element.
 * @param props.isPlayAllDisabled - Whether there is no playable target.
 * @param props.listRef - Ref to the track list for scroll-to-list.
 * @param props.listStyle - Track list container style.
 * @param props.modal - Add-to-playlist modal element.
 * @param props.onHeaderLayout - Measures the header wrapper height.
 * @param props.onPressPlayAll - Starts the smart play-all target.
 * @param props.onScrollToList - Scrolls the list past the header.
 * @param props.palette - Artwork palette.
 * @param props.renderItem - Track row renderer.
 * @param props.search - Filtered rows, header measurements and the in-flow pill.
 * @param props.statusBarStyle - Status-bar style for the palette background.
 * @param props.theme - Active theme fallback colors.
 * @param props.title - Playlist title.
 */
export const PlaylistScreenContent = ({
  artwork,
  blurhash,
  cacheStatus,
  description,
  dialog,
  isPlayAllDisabled,
  listRef,
  listStyle,
  modal,
  onHeaderLayout,
  onPressPlayAll,
  onScrollToList,
  palette,
  renderItem,
  search,
  statusBarStyle,
  theme,
  title,
}: {
  artwork: null | string | undefined
  blurhash?: null | string
  cacheStatus: PlaylistCacheStatus
  description?: string
  dialog: ReactNode
  isPlayAllDisabled: boolean
  listRef: RefObject<FlatList<TracksListData[number]> | null>
  listStyle: StyleProp<ViewStyle>
  modal: ReactNode
  onHeaderLayout: (event: LayoutChangeEvent) => void
  onPressPlayAll: () => void
  onScrollToList: () => void
  palette: ArtworkPaletteResult
  renderItem: ListRenderItem<TracksListData[number]>
  search: PlaylistSearchScreenState
  statusBarStyle: StatusBarStyle
  theme: ThemeColors
  title: string
}) => (
  <InsetSyncView edges={INSET_SYNC_LATERAL_EDGES}>
    <View style={screenStyles.page}>
      <PlaylistBackground backgroundColor={palette.bottomColor} />
      <StatusBar style={statusBarStyle} />
      <PlaylistTrackList
        ref={listRef}
        style={listStyle}
        renderItem={renderItem}
        data={search.tracksListData}
        onScroll={search.scrollHandler}
        pullGesture={search.pullGesture}
        contentPull={search.contentPull}
        emptyMessage={search.emptyMessage}
        reserveHeight={search.reserveHeight}
        separatorRightInset={SLIDER_REST_INSET}
        separatorColor={palette.colors.separator}
        emptyMessageColor={palette.colors.textMuted}
        headerElement={
          <>
            {search.searchItem}
            <PlaylistScreenHeader
              theme={theme}
              title={title}
              artwork={artwork}
              palette={palette}
              blurhash={blurhash}
              playlistTitle={title}
              cacheStatus={cacheStatus}
              description={description}
              onLayout={onHeaderLayout}
              onPressPlayAll={onPressPlayAll}
              onScrollToList={onScrollToList}
              contentPull={search.contentPull}
              tracksData={search.allTracksData}
              reserveHeight={search.reserveHeight}
              isPlayAllDisabled={isPlayAllDisabled}
              headerImageHeight={search.headerImageHeight}
            />
          </>
        }
      />
      {modal}
      {dialog}
    </View>
  </InsetSyncView>
)
