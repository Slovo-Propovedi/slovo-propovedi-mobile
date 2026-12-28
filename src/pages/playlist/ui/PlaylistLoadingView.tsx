import { StatusBar, type StatusBarStyle } from 'expo-status-bar'
import { type FocusEvent, type LayoutChangeEvent, ScrollView, View } from 'react-native'
import { TracksListSkeleton } from 'entities/track-list'
import { INSET_SYNC_LATERAL_EDGES, InsetSyncView } from 'shared/ui/inset-sync'
import { useScreenChromePadding } from 'shared/ui/layout'
import { INDENTS, type ThemeColors } from 'shared/ui/theme'
import { type ArtworkPaletteResult } from '../lib/useArtworkPalette'
import { type PlaylistCacheStatus } from '../lib/usePlaylistCacheStatus'
import { PlaylistBackground } from './PlaylistBackground'
import { PlaylistScreenHeader } from './PlaylistScreenHeader'
import { screenStyles } from './styles'
import { type PlaylistSearchScreenState } from './usePlaylistSearchScreen.types'

const SKELETON_ROWS = 6

/**
 * First-frame loading state of the playlist screen: the hero header paints at
 * once with the brand placeholder cover, while the track-list skeleton rows
 * stand in for the tracks still resolving.
 * @param props - Hero metadata, palette, search wiring and active theme.
 * @param props.artwork - Playlist artwork URI.
 * @param props.blurhash - Playlist cover BlurHash shown while the artwork loads.
 * @param props.cacheStatus - Shared cache-status snapshot for the hero tracks.
 * @param props.description - Playlist description, if any.
 * @param props.imageHeight - Original cover height; decodes the placeholder at the source aspect.
 * @param props.imageWidth - Original cover width; decodes the placeholder at the source aspect.
 * @param props.isPlayAllDisabled - Whether there is no playable target.
 * @param props.onActionFocus - Reports a focused hero action for chrome scroll.
 * @param props.onHeaderLayout - Measures the header wrapper height.
 * @param props.onPressPlayAll - Starts the smart play-all target.
 * @param props.onScrollToList - Scrolls the list past the header.
 * @param props.palette - Artwork palette.
 * @param props.search - Search wiring (pull, reserve and header measurements).
 * @param props.statusBarStyle - Status-bar style for the palette background.
 * @param props.theme - Active theme fallback colors.
 * @param props.title - Playlist title.
 */
export const PlaylistLoadingView = ({
  artwork,
  blurhash,
  cacheStatus,
  description,
  imageHeight,
  imageWidth,
  isPlayAllDisabled,
  onActionFocus,
  onHeaderLayout,
  onPressPlayAll,
  onScrollToList,
  palette,
  search,
  statusBarStyle,
  theme,
  title,
}: {
  artwork: null | string | undefined
  blurhash?: null | string
  cacheStatus: PlaylistCacheStatus
  description?: string
  imageHeight?: null | number
  imageWidth?: null | number
  isPlayAllDisabled: boolean
  onActionFocus?: (event: FocusEvent) => void
  onHeaderLayout: (event: LayoutChangeEvent) => void
  onPressPlayAll: () => void
  onScrollToList: () => void
  palette: ArtworkPaletteResult
  search: PlaylistSearchScreenState
  statusBarStyle: StatusBarStyle
  theme: ThemeColors
  title: string
}) => {
  const { bottomChromeHeight, topChromeHeight } = useScreenChromePadding()

  return (
    <InsetSyncView edges={INSET_SYNC_LATERAL_EDGES} backgroundColor={palette.bottomColor}>
      <View style={screenStyles.page}>
        <PlaylistBackground backgroundColor={palette.bottomColor} />
        <StatusBar style={statusBarStyle} />
        <ScrollView
          style={screenStyles.transparentList}
          contentContainerStyle={{
            paddingBottom: bottomChromeHeight + INDENTS.low,
            paddingTop: topChromeHeight,
          }}
        >
          <PlaylistScreenHeader
            theme={theme}
            title={title}
            artwork={artwork}
            palette={palette}
            blurhash={blurhash}
            isHeroControlsHidden
            playlistTitle={title}
            imageWidth={imageWidth}
            imageHeight={imageHeight}
            cacheStatus={cacheStatus}
            description={description}
            onLayout={onHeaderLayout}
            onActionFocus={onActionFocus}
            onPressPlayAll={onPressPlayAll}
            onScrollToList={onScrollToList}
            contentPull={search.contentPull}
            tracksData={search.allTracksData}
            reserveHeight={search.reserveHeight}
            isPlayAllDisabled={isPlayAllDisabled}
            headerImageHeight={search.headerImageHeight}
          />
          <TracksListSkeleton rowCount={SKELETON_ROWS} />
        </ScrollView>
      </View>
    </InsetSyncView>
  )
}
