import { memo, useEffect, useState } from 'react'
import { View, type ViewStyle } from 'react-native'
import Animated, {
  type AnimatedStyle,
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
} from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { getListEnterPose } from '../../lib/getMorphPoses'
import { resolveArtworkBlurhash } from '../../lib/resolveArtworkBlurhash'
import { type PlaylistMenuSlot } from '../../model/PlaylistMenuSlot'
import { type MorphSlotProps } from '../../model/useMorphSlots'
import { usePlaylistTopBlockHide } from '../../model/usePlaylistTopBlockHide'
import { type createStyles } from '../ExpandablePlayer/styles'
import { CompactPlaylistCoverRow } from './CompactPlaylistCoverRow'
import { PlaylistInlineHeader } from './PlaylistInlineHeader'
import { PlaylistInlineList } from './PlaylistInlineList'
import { playlistInlineRoot, playlistInlineStyles } from './PlaylistInlineView.styles'

/**
 * Full list-mode surface of the fullscreen player: compact cover row, playlist
 * header and the borderless queue.
 * The compact row sits in flow and fades as the queue scrolls; the header and
 * the list share one translating block that slides up by the faded row height.
 * The list frame starts at the header's bottom edge, so the scroll view clips
 * rows there — content never renders above the header. The block's negative
 * bottom margin keeps the list reaching the pinned transport block below.
 * @param root0 - View props.
 * @param root0.audio - Current sermon.
 * @param root0.coverStyle - Staged collapse opacity of the cover group.
 * @param root0.insets - Applied safe-area insets.
 * @param root0.isMorphing - Whether the shared layer currently owns the artwork.
 * @param root0.listSlotProps - Placeholder geometry handed to the shared morph layer.
 * @param root0.morphProgress - Shared morph progress (0 = cover, 1 = list).
 * @param root0.onAddToPlaylist - Opens the add-to-playlist modal.
 * @param root0.playlist - Queue rendered inline.
 * @param root0.playlistMenuComponent - Injected playlist header menu.
 * @param root0.scrollY - Shared list offset driving the compact-row hide.
 * @param root0.styles - Fullscreen player styles.
 */
export const PlaylistInlineView = memo(
  ({
    audio,
    coverStyle,
    insets,
    isMorphing = false,
    listSlotProps,
    morphProgress,
    onAddToPlaylist,
    playlist,
    playlistMenuComponent,
    scrollY,
    styles,
  }: {
    audio: AudioPlayerData
    coverStyle?: AnimatedStyle<ViewStyle>
    insets: { left: number; right: number; top: number }
    isMorphing?: boolean
    listSlotProps?: MorphSlotProps
    morphProgress: SharedValue<number>
    onAddToPlaylist?: (sermon: AudioPlayerData) => void
    playlist: PlaylistData
    playlistMenuComponent?: PlaylistMenuSlot
    scrollY: SharedValue<number>
    styles: ReturnType<typeof createStyles>
  }) => {
    const [compactRowHeight, setCompactRowHeight] = useState(0)
    const blockHide = usePlaylistTopBlockHide(scrollY, compactRowHeight)
    const reducedMotion = useReducedMotion()
    const enterStyle = useAnimatedStyle(() => {
      const pose = getListEnterPose(morphProgress.value, reducedMotion)

      return { opacity: pose.opacity, transform: [{ translateY: pose.translateY }] }
    })

    // The shared value lives above the list; return it to the top when the queue
    // closes so the next open starts visible.
    useEffect(
      () => () => {
        scrollY.value = 0
      },
      [scrollY],
    )

    return (
      <View style={playlistInlineRoot(insets)}>
        <Animated.View
          style={blockHide.compactStyle}
          pointerEvents={blockHide.isHidden ? 'none' : 'box-none'}
          onLayout={event => setCompactRowHeight(event.nativeEvent.layout.height)}
        >
          <CompactPlaylistCoverRow
            audio={audio}
            styles={styles}
            playlist={playlist}
            coverStyle={coverStyle}
            enterStyle={enterStyle}
            isMorphing={isMorphing}
            slotProps={listSlotProps}
            onAddToPlaylist={onAddToPlaylist}
            blurhash={resolveArtworkBlurhash(audio, playlist)}
          />
        </Animated.View>
        <Animated.View
          pointerEvents='box-none'
          style={[
            playlistInlineStyles.translatingBlock,
            { marginBottom: -compactRowHeight },
            blockHide.overlayStyle,
          ]}
        >
          <PlaylistInlineHeader
            style={enterStyle}
            playlist={playlist}
            playlistMenuComponent={playlistMenuComponent}
          />
          <PlaylistInlineList
            scrollY={scrollY}
            style={enterStyle}
            playlist={playlist}
            currentAudioId={audio.id}
            onAddToPlaylist={onAddToPlaylist}
          />
        </Animated.View>
      </View>
    )
  },
)
