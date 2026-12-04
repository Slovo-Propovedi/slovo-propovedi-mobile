import { View } from 'react-native'
import { CoverImage } from 'shared/ui/cover-image'
import { type ThemeColors } from 'shared/ui/theme'
import { PlayingStatusOrChacheIcon } from './PlayingStatusOrChacheIcon'
import { createPlaylistVariantStyles } from './playlistVariantStyles'
import { createTracksListStyles } from './styles'
import { type TracksListItemVariant } from './types'

/**
 * Row artwork corner: the cover, the in-flight download fill and the
 * playing/cache badge. The playlist variant hands the badge a palette-inverted
 * pair (text color as the plate, palette background as the glyph), so the badge
 * follows the artwork background instead of the theme.
 * @param props - Cover, cache/playback flags and the palette colors.
 * @param props.artwork - Cover URI, or null/undefined without artwork.
 * @param props.backgroundColor - Palette background for the inverted badge.
 * @param props.blurhash - BlurHash placeholder shown while the artwork loads.
 * @param props.imageHeight - Original cover height; decodes the placeholder at the source aspect.
 * @param props.imageWidth - Original cover width; decodes the placeholder at the source aspect.
 * @param props.isAudioPlaying - Whether audio is really playing (sound bars).
 * @param props.isCached - Whether the sermon is cached offline.
 * @param props.isCompleted - Whether listening progress reached 1.
 * @param props.isDownloading - Whether a cache download is in flight.
 * @param props.isPlaying - Whether this row is the current track.
 * @param props.isQueued - Whether the sermon waits in the cache queue.
 * @param props.isSermonCachingEnabled - Global sermon-caching setting.
 * @param props.progressValue - In-flight download progress 0..1.
 * @param props.textColor - Palette text color for the playlist variant.
 * @param props.theme - Active theme fallback colors.
 * @param props.variant - Row look; `playlist` opts into the palette badge.
 */
export const TracksListAlbumArt = ({
  artwork,
  backgroundColor,
  blurhash,
  imageHeight,
  imageWidth,
  isAudioPlaying,
  isCached,
  isCompleted,
  isDownloading,
  isPlaying,
  isQueued,
  isSermonCachingEnabled,
  progressValue,
  textColor,
  theme,
  variant = 'default',
}: {
  artwork?: null | string
  backgroundColor?: string
  blurhash?: null | string
  /** Original cover image height; decodes the placeholder at the source aspect. */
  imageHeight?: null | number
  /** Original cover image width; decodes the placeholder at the source aspect. */
  imageWidth?: null | number
  isAudioPlaying: boolean
  isCached: boolean
  isCompleted: boolean
  isDownloading: boolean
  isPlaying: boolean
  isQueued?: boolean
  isSermonCachingEnabled: boolean
  progressValue: number
  textColor?: string
  theme: ThemeColors
  variant?: TracksListItemVariant
}) => {
  const tracksListStyles = createTracksListStyles(theme)
  const isPlaylist = variant === 'playlist'
  const variantStyles = isPlaylist ? createPlaylistVariantStyles(textColor ?? theme.text) : null
  const badgeColors =
    isPlaylist && textColor !== undefined && backgroundColor !== undefined
      ? { background: textColor, icon: backgroundColor }
      : undefined

  return (
    <View style={tracksListStyles.albumArtContainer}>
      <CoverImage
        uri={artwork}
        blurhash={blurhash}
        imageWidth={imageWidth}
        imageHeight={imageHeight}
        testID='tracks-list-item-artwork'
        style={[
          tracksListStyles.albumArt,
          variantStyles?.albumArt,
          isCompleted && tracksListStyles.albumArtCompleted,
          isPlaying && tracksListStyles.albumArtPlaying,
        ]}
      />
      {isDownloading && (
        <View style={tracksListStyles.progressBarBackground}>
          <View style={[tracksListStyles.progressBarFill, { width: `${progressValue * 100}%` }]} />
        </View>
      )}
      {!isDownloading && (!isCached || isPlaying) && (
        <PlayingStatusOrChacheIcon
          theme={theme}
          isQueued={isQueued}
          isPlaying={isPlaying}
          badgeColors={badgeColors}
          isAudioPlaying={isAudioPlaying}
          isSermonCachingEnabled={isSermonCachingEnabled}
        />
      )}
    </View>
  )
}
