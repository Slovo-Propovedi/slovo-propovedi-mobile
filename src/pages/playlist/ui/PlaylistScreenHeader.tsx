import { type FocusEvent, type LayoutChangeEvent } from 'react-native'
import { type SharedValue } from 'react-native-reanimated'
import { type ThemeColors } from 'shared/ui/theme'
import { type TrackToCache } from '../lib/PlaylistOfflineService'
import { type ArtworkPaletteResult } from '../lib/useArtworkPalette'
import { type PlaylistCacheStatus } from '../lib/usePlaylistCacheStatus'
import { PlaylistHeader } from './PlaylistHeader'
import { PlaylistHeroControls } from './PlaylistHeroControls'
import { PlaylistPullBlock } from './PlaylistPullBlock'

/**
 * Measured playlist header wrapper: the hero cover plus the transparent info
 * block, with the hero controls composed by the screen. While the user pulls at
 * the list top, the wrapper slides down by the damped pull; the sermon cells
 * read the same value and move with it, so the list never slides under the
 * hero. The cover's cropped top reserve then fills the vacated band. The
 * transform never affects layout, so the measured header and the scroll-to-list
 * anchor stay put.
 * @param props - Playlist metadata, palette, cache source and screen handlers.
 * @param props.artwork - Playlist artwork URI.
 * @param props.blurhash - Playlist cover BlurHash shown while the artwork loads.
 * @param props.cacheStatus - Shared cache-status snapshot for the hero tracks.
 * @param props.contentPull - Downward translation driven by the active pull.
 * @param props.description - Playlist description, if any.
 * @param props.headerImageHeight - Capped visible hero cover height.
 * @param props.imageHeight - Original cover height; decodes the placeholder at the source aspect.
 * @param props.imageWidth - Original cover width; decodes the placeholder at the source aspect.
 * @param props.isHeroControlsHidden - Hides the hero action buttons row (preacher page).
 * @param props.isPlayAllDisabled - Whether there is no playable target.
 * @param props.onActionFocus - Reports a focused hero action for chrome scroll.
 * @param props.onInfoBlockLayout - Reports the title+description block height for the TV focus viewport trim.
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
  blurhash,
  cacheStatus,
  contentPull,
  description,
  headerImageHeight,
  imageHeight,
  imageWidth,
  isHeroControlsHidden,
  isPlayAllDisabled,
  onActionFocus,
  onInfoBlockLayout,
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
  /** Playlist cover BlurHash for the hero while the artwork loads. */
  blurhash?: null | string
  cacheStatus: PlaylistCacheStatus
  contentPull: SharedValue<number>
  description?: string
  headerImageHeight: number
  /** Original cover height; decodes the placeholder at the source aspect. */
  imageHeight?: null | number
  /** Original cover width; decodes the placeholder at the source aspect. */
  imageWidth?: null | number
  /** Hides the hero action buttons row (the preacher page shows no hero buttons). */
  isHeroControlsHidden?: boolean
  isPlayAllDisabled: boolean
  onActionFocus?: (event: FocusEvent) => void
  onInfoBlockLayout?: (event: LayoutChangeEvent) => void
  onLayout: (event: LayoutChangeEvent) => void
  onPressPlayAll: () => void
  onScrollToList: () => void
  palette: ArtworkPaletteResult
  playlistTitle: string
  reserveHeight: number
  theme: ThemeColors
  title: string
  tracksData: TrackToCache[]
}) => (
  // The pull pose is capped at the reserve: the frozen pose is held while the
  // pill is open, and a rotation can shrink the reserve below it, so rendering
  // past the reserve would open a gap above the cover.
  <PlaylistPullBlock onLayout={onLayout} contentPull={contentPull} reserveHeight={reserveHeight}>
    <PlaylistHeader
      title={title}
      artwork={artwork}
      palette={palette}
      blurhash={blurhash}
      imageWidth={imageWidth}
      imageHeight={imageHeight}
      description={description}
      reserveHeight={reserveHeight}
      onInfoBlockLayout={onInfoBlockLayout}
      headerImageHeight={headerImageHeight}
      controls={
        isHeroControlsHidden ? undefined : (
          <PlaylistHeroControls
            theme={theme}
            palette={palette}
            tracksData={tracksData}
            cacheStatus={cacheStatus}
            playlistTitle={playlistTitle}
            onActionFocus={onActionFocus}
            onPressPlayAll={onPressPlayAll}
            onScrollToList={onScrollToList}
            isPlayAllDisabled={isPlayAllDisabled}
          />
        )
      }
    />
  </PlaylistPullBlock>
)
