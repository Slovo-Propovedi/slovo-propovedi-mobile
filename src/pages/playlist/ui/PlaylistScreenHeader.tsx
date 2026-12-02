import { type LayoutChangeEvent, View } from 'react-native'
import { type ThemeColors } from 'shared/ui/theme'
import { type TrackToCache } from '../lib/PlaylistOfflineService'
import { type ArtworkPaletteResult } from '../lib/useArtworkPalette'
import { PlaylistHeader } from './PlaylistHeader'
import { PlaylistHeroControls } from './PlaylistHeroControls'

/**
 * Measured playlist header wrapper: the hero cover plus the transparent info
 * block, with the hero controls composed by the screen.
 * @param props - Playlist metadata, palette, cache source and screen handlers.
 * @param props.artwork - Playlist artwork URI.
 * @param props.description - Playlist description, if any.
 * @param props.headerImageHeight - Capped hero cover height.
 * @param props.isPlayAllDisabled - Whether there is no playable target.
 * @param props.onLayout - Measures the whole header for scroll-to-list.
 * @param props.onPressPlayAll - Starts the smart play-all target.
 * @param props.onScrollToList - Scrolls the list past this header.
 * @param props.palette - Artwork palette.
 * @param props.playlistTitle - Title used by offline notifications.
 * @param props.theme - Active theme fallback colors.
 * @param props.title - Playlist title.
 * @param props.tracksData - Tracks the offline button caches.
 */
export const PlaylistScreenHeader = ({
  artwork,
  description,
  headerImageHeight,
  isPlayAllDisabled,
  onLayout,
  onPressPlayAll,
  onScrollToList,
  palette,
  playlistTitle,
  theme,
  title,
  tracksData,
}: {
  artwork: null | string | undefined
  description?: string
  headerImageHeight: number
  isPlayAllDisabled: boolean
  onLayout: (event: LayoutChangeEvent) => void
  onPressPlayAll: () => void
  onScrollToList: () => void
  palette: ArtworkPaletteResult
  playlistTitle: string
  theme: ThemeColors
  title: string
  tracksData: TrackToCache[]
}) => (
  <View onLayout={onLayout}>
    <PlaylistHeader
      title={title}
      theme={theme}
      artwork={artwork}
      palette={palette}
      description={description}
      headerImageHeight={headerImageHeight}
      controls={
        <PlaylistHeroControls
          theme={theme}
          palette={palette}
          tracksData={tracksData}
          playlistTitle={playlistTitle}
          onPressPlayAll={onPressPlayAll}
          onScrollToList={onScrollToList}
          isPlayAllDisabled={isPlayAllDisabled}
        />
      }
    />
  </View>
)
