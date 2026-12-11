import { memo } from 'react'
import { View, type ViewStyle } from 'react-native'
import Animated, { type AnimatedStyle } from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { MovingText, useMarqueeCycle } from 'shared/ui'
import { getPlayerSubtitle } from '../../lib/getPlayerSubtitle'
import { type MorphSlotProps } from '../../model/useMorphSlots'
import { type createStyles } from '../ExpandablePlayer/styles'
import { PlayerFavoriteButtons } from './PlayerFavoriteButtons'
import { playlistInlineStyles } from './PlaylistInlineView.styles'

/**
 * Compact header of the inline queue: the artwork square shrinks to a row-sized
 * slot next to the track title/subtitle, while the favorite cluster moves up
 * from the bottom actions row. The shared morph layer owns the artwork at every
 * rest state, so this row always renders the placeholder slot and never its own
 * `CoverImage`; the texts and favorites enter with the queue's shared slide.
 * Memoized so the content's per-tick re-renders never reach it.
 * @param root0 - Row props.
 * @param root0.audio - Current sermon backing the title and favorites.
 * @param root0.coverStyle - Staged collapse opacity shared with the artwork group.
 * @param root0.enterStyle - Morph enter pose (opacity plus shared slide).
 * @param root0.onAddToPlaylist - Opens the add-to-playlist modal.
 * @param root0.playlist - Queue supplying the playlist-context subtitle.
 * @param root0.slotProps - Placeholder geometry handed to the shared morph layer.
 * @param root0.styles - Fullscreen player styles (favorite button reuse).
 */
export const CompactPlaylistCoverRow = memo(
  ({
    audio,
    coverStyle,
    enterStyle,
    onAddToPlaylist,
    playlist,
    slotProps,
    styles,
  }: {
    audio: AudioPlayerData
    coverStyle?: AnimatedStyle<ViewStyle>
    enterStyle?: AnimatedStyle<ViewStyle>
    onAddToPlaylist?: (sermon: AudioPlayerData) => void
    playlist: PlaylistData
    slotProps?: MorphSlotProps
    styles: ReturnType<typeof createStyles>
  }) => {
    const subtitle = getPlayerSubtitle(audio, playlist)
    // The title owns the marquee cycle; the subtitle follows it, so both lines
    // restart together and neither overruns the other's rhythm.
    const marqueeCycle = useMarqueeCycle()

    return (
      <Animated.View style={[playlistInlineStyles.compactRow, coverStyle]}>
        <View {...(slotProps ?? {})} style={playlistInlineStyles.compactArtwork} />
        <Animated.View style={[playlistInlineStyles.compactTextContainer, enterStyle]}>
          <MovingText
            fadeEdge
            autoStart
            text={audio.title || ''}
            publishCycle={marqueeCycle}
            style={playlistInlineStyles.compactTitle}
          />
          <MovingText
            fadeEdge
            text={subtitle}
            followCycle={marqueeCycle}
            style={playlistInlineStyles.compactSubtitle}
          />
        </Animated.View>
        <Animated.View style={[playlistInlineStyles.compactFavorites, enterStyle]}>
          <PlayerFavoriteButtons audio={audio} styles={styles} onAddToPlaylist={onAddToPlaylist} />
        </Animated.View>
      </Animated.View>
    )
  },
)
