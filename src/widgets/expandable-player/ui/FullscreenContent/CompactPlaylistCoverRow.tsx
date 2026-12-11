import { memo } from 'react'
import { Text, View, type ViewStyle } from 'react-native'
import Animated, { type AnimatedStyle } from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { CoverImage, MovingText } from 'shared/ui'
import { getPlayerSubtitle } from '../../lib/getPlayerSubtitle'
import { type MorphSlotProps } from '../../model/useMorphSlots'
import { type createStyles } from '../ExpandablePlayer/styles'
import { PlayerFavoriteButtons } from './PlayerFavoriteButtons'
import { playlistInlineStyles } from './PlaylistInlineView.styles'

/**
 * Compact header of the inline queue: the artwork square shrinks to a row-sized
 * cover next to the track title/subtitle, while the favorite cluster moves up
 * from the bottom actions row. The ⋮ song menu anchor stays in the pinned
 * actions row, so this row keeps only the favourites.
 *
 * During the morph the shared artwork layer owns the cover and this row shows a
 * transparent placeholder; its texts and favorites enter with the queue's
 * shared downward offset. Memoized so the content's per-tick re-renders never
 * reach it.
 * @param root0 - Row props.
 * @param root0.audio - Current sermon backing the cover, title and favorite state.
 * @param root0.blurhash - Cover BlurHash while the artwork decodes.
 * @param root0.coverStyle - Staged collapse opacity shared with the artwork group.
 * @param root0.enterStyle - Morph enter pose (opacity plus shared slide).
 * @param root0.isMorphing - Whether the shared layer currently owns the artwork.
 * @param root0.onAddToPlaylist - Opens the add-to-playlist modal.
 * @param root0.playlist - Queue supplying the playlist-context subtitle.
 * @param root0.slotProps - Placeholder geometry handed to the shared morph layer.
 * @param root0.styles - Fullscreen player styles (favorite button reuse).
 */
export const CompactPlaylistCoverRow = memo(
  ({
    audio,
    blurhash,
    coverStyle,
    enterStyle,
    isMorphing = false,
    onAddToPlaylist,
    playlist,
    slotProps,
    styles,
  }: {
    audio: AudioPlayerData
    blurhash?: null | string
    coverStyle?: AnimatedStyle<ViewStyle>
    enterStyle?: AnimatedStyle<ViewStyle>
    isMorphing?: boolean
    onAddToPlaylist?: (sermon: AudioPlayerData) => void
    playlist: PlaylistData
    slotProps?: MorphSlotProps
    styles: ReturnType<typeof createStyles>
  }) => (
    <Animated.View style={[playlistInlineStyles.compactRow, coverStyle]}>
      {isMorphing ? (
        <View {...(slotProps ?? {})} style={playlistInlineStyles.compactArtwork} />
      ) : (
        <CoverImage
          eager
          transition={0}
          uri={audio.artwork}
          blurhash={blurhash}
          allowDownscaling={false}
          style={playlistInlineStyles.compactArtwork}
        />
      )}
      <Animated.View style={[playlistInlineStyles.compactTextContainer, enterStyle]}>
        <MovingText autoStart text={audio.title || ''} style={playlistInlineStyles.compactTitle} />
        <Text style={playlistInlineStyles.compactSubtitle}>
          {getPlayerSubtitle(audio, playlist)}
        </Text>
      </Animated.View>
      <Animated.View style={[playlistInlineStyles.compactFavorites, enterStyle]}>
        <PlayerFavoriteButtons audio={audio} styles={styles} onAddToPlaylist={onAddToPlaylist} />
      </Animated.View>
    </Animated.View>
  ),
)
