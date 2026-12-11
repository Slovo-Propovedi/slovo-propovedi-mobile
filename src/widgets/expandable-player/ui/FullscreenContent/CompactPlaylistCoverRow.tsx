import { memo } from 'react'
import { Text, View, type ViewStyle } from 'react-native'
import Animated, { type AnimatedStyle } from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { CoverImage, MovingText } from 'shared/ui'
import { getPlayerSubtitle } from '../../lib/getPlayerSubtitle'
import { type createStyles } from '../ExpandablePlayer/styles'
import { PlayerFavoriteButtons } from './PlayerFavoriteButtons'
import { playlistInlineStyles } from './PlaylistInlineView.styles'

/**
 * Compact header of the inline queue: the artwork square shrinks to a row-sized
 * cover next to the track title/subtitle, while the favorite cluster moves up
 * from the bottom actions row. The ⋮ song menu anchor stays in the pinned
 * actions row, so this row keeps only the favourites. Memoized so the
 * fullscreen content's per-tick re-renders never reach it.
 * @param root0 - Row props.
 * @param root0.audio - Current sermon backing the cover, title and favorite state.
 * @param root0.blurhash - Cover BlurHash while the artwork decodes.
 * @param root0.coverStyle - Staged collapse opacity shared with the artwork group.
 * @param root0.onAddToPlaylist - Opens the add-to-playlist modal.
 * @param root0.playlist - Queue supplying the playlist-context subtitle.
 * @param root0.styles - Fullscreen player styles (favorite button reuse).
 */
export const CompactPlaylistCoverRow = memo(
  ({
    audio,
    blurhash,
    coverStyle,
    onAddToPlaylist,
    playlist,
    styles,
  }: {
    audio: AudioPlayerData
    blurhash?: null | string
    coverStyle?: AnimatedStyle<ViewStyle>
    onAddToPlaylist?: (sermon: AudioPlayerData) => void
    playlist: PlaylistData
    styles: ReturnType<typeof createStyles>
  }) => (
    <Animated.View style={[playlistInlineStyles.compactRow, coverStyle]}>
      <CoverImage
        eager
        transition={0}
        uri={audio.artwork}
        blurhash={blurhash}
        allowDownscaling={false}
        style={playlistInlineStyles.compactArtwork}
      />
      <View style={playlistInlineStyles.compactTextContainer}>
        <MovingText autoStart text={audio.title || ''} style={playlistInlineStyles.compactTitle} />
        <Text style={playlistInlineStyles.compactSubtitle}>
          {getPlayerSubtitle(audio, playlist)}
        </Text>
      </View>
      <PlayerFavoriteButtons audio={audio} styles={styles} onAddToPlaylist={onAddToPlaylist} />
    </Animated.View>
  ),
)
