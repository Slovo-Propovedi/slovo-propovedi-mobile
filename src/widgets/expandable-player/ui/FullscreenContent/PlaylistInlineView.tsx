import { memo, useEffect } from 'react'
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
import { type PlaylistMenuSlot } from '../../model/PlaylistMenuSlot'
import { type MorphSlotProps } from '../../model/useMorphSlots'
import { type createStyles } from '../ExpandablePlayer/styles'
import { CompactPlaylistCoverRow } from './CompactPlaylistCoverRow'
import { PlaylistInlineHeader } from './PlaylistInlineHeader'
import { PlaylistInlineList } from './PlaylistInlineList'
import { playlistInlineRoot, playlistInlineStyles } from './PlaylistInlineView.styles'

/**
 * Full list-mode surface of the fullscreen player: compact cover row, playlist
 * header and the borderless queue.
 * The scroll-driven motion of the top block is owned by the parent (which also
 * feeds the same compact offset to the shared artwork layer), so this view stays
 * a thin renderer. The row and the header+list block share one clip at the panel
 * edge: the row slides up under that edge with the scroll, while the header
 * parks there, so the queue never fades and never shows through.
 */
export const PlaylistInlineView = memo(
  ({
    audio,
    compactRowHeight,
    compactStyle,
    coverStyle,
    insets,
    isCompactRowHidden,
    isMorphing = false,
    listSlotProps,
    morphProgress,
    onAddToPlaylist,
    onCompactRowHeightChange,
    overlayStyle,
    playlist,
    playlistMenuComponent,
    scrollY,
    styles,
  }: {
    audio: AudioPlayerData
    compactRowHeight: number
    compactStyle: AnimatedStyle<ViewStyle>
    coverStyle?: AnimatedStyle<ViewStyle>
    insets: { left: number; right: number; top: number }
    isCompactRowHidden: boolean
    isMorphing?: boolean
    listSlotProps?: MorphSlotProps
    morphProgress: SharedValue<number>
    onAddToPlaylist?: (sermon: AudioPlayerData) => void
    onCompactRowHeightChange: (height: number) => void
    overlayStyle: AnimatedStyle<ViewStyle>
    playlist: PlaylistData
    playlistMenuComponent?: PlaylistMenuSlot
    scrollY: SharedValue<number>
    styles: ReturnType<typeof createStyles>
  }) => {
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
        <View style={playlistInlineStyles.clipArea}>
          <Animated.View
            style={compactStyle}
            pointerEvents={isCompactRowHidden ? 'none' : 'box-none'}
            onLayout={event => onCompactRowHeightChange(event.nativeEvent.layout.height)}
          >
            <CompactPlaylistCoverRow
              audio={audio}
              styles={styles}
              playlist={playlist}
              coverStyle={coverStyle}
              enterStyle={enterStyle}
              slotProps={listSlotProps}
              onAddToPlaylist={onAddToPlaylist}
            />
          </Animated.View>
          <Animated.View
            pointerEvents='box-none'
            style={[
              playlistInlineStyles.translatingBlock,
              { marginBottom: -compactRowHeight },
              overlayStyle,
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
              isListSettled={!isMorphing}
              onAddToPlaylist={onAddToPlaylist}
            />
          </Animated.View>
        </View>
      </View>
    )
  },
)
