import { type LayoutChangeEvent } from 'react-native'
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated'
import { type ThemeColors } from 'shared/ui/theme'
import { type TrackToCache } from '../lib/PlaylistOfflineService'
import { type ArtworkPaletteResult } from '../lib/useArtworkPalette'
import { PlaylistHeader } from './PlaylistHeader'
import { PlaylistHeroControls } from './PlaylistHeroControls'

/**
 * Measured playlist header wrapper: the hero cover plus the transparent info
 * block, with the hero controls composed by the screen. While the user pulls at
 * the list top, the wrapper slides down by the damped pull; the cover's cropped
 * top reserve then fills the vacated band. The transform never affects layout,
 * so the measured header and the scroll-to-list anchor stay put.
 * @param props - Playlist metadata, palette, cache source and screen handlers.
 * @param props.artwork - Playlist artwork URI.
 * @param props.contentPull - Downward translation driven by the active pull.
 * @param props.description - Playlist description, if any.
 * @param props.headerImageHeight - Capped visible hero cover height.
 * @param props.isPlayAllDisabled - Whether there is no playable target.
 * @param props.onLayout - Measures the whole header for scroll-to-list.
 * @param props.onPressPlayAll - Starts the smart play-all target.
 * @param props.onScrollToList - Scrolls the list past this header.
 * @param props.palette - Artwork palette.
 * @param props.playlistTitle - Title used by offline notifications.
 * @param props.reserveHeight - Cropped top reserve that fills the pull gap.
 * @param props.theme - Active theme fallback colors.
 * @param props.title - Playlist title.
 * @param props.tracksData - Tracks the offline button caches.
 */
export const PlaylistScreenHeader = ({
  artwork,
  contentPull,
  description,
  headerImageHeight,
  isPlayAllDisabled,
  onLayout,
  onPressPlayAll,
  onScrollToList,
  palette,
  playlistTitle,
  reserveHeight,
  theme,
  title,
  tracksData,
}: {
  artwork: null | string | undefined
  contentPull: SharedValue<number>
  description?: string
  headerImageHeight: number
  isPlayAllDisabled: boolean
  onLayout: (event: LayoutChangeEvent) => void
  onPressPlayAll: () => void
  onScrollToList: () => void
  palette: ArtworkPaletteResult
  playlistTitle: string
  reserveHeight: number
  theme: ThemeColors
  title: string
  tracksData: TrackToCache[]
}) => {
  // The pull pose is capped at the reserve: the frozen pose is held while the
  // pill is open, and a rotation can shrink the reserve below it, so rendering
  // past the reserve would open a gap above the cover.
  const pullStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: Math.min(contentPull.value, reserveHeight) }],
  }))

  return (
    <Animated.View style={pullStyle} onLayout={onLayout}>
      <PlaylistHeader
        title={title}
        artwork={artwork}
        palette={palette}
        description={description}
        reserveHeight={reserveHeight}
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
    </Animated.View>
  )
}
