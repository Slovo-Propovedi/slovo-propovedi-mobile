import { memo, type RefObject, useLayoutEffect } from 'react'
import { View, type ViewInstance, type ViewStyle } from 'react-native'
import {
  type AnimatedStyle,
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
} from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { markListFocusExcluded } from 'shared/lib/list-navigation'
import { getListEnterPose } from '../../lib/getMorphPoses'
import { type PlaylistMenuSlot } from '../../model/PlaylistMenuSlot'
import { type MorphSlotProps } from '../../model/useMorphSlots'
import { type createStyles } from '../ExpandablePlayer/styles'
import { CompactPlaylistCoverRow } from './CompactPlaylistCoverRow'
import { PlaylistInlineList } from './PlaylistInlineList'
import { PlaylistInlineStickyBand } from './PlaylistInlineStickyBand'
import { playlistInlineRoot, playlistInlineStyles } from './PlaylistInlineView.styles'
import { usePlaylistInlineHeaderHeight } from './usePlaylistInlineHeaderHeight'

/**
 * Full list-mode surface of the fullscreen player. The compact cover row is the
 * list's first scroll cell and the playlist header is the native sticky cell
 * that pins at the panel edge, so one native scroll offset drives everything:
 * the rows, the compact cover and the artwork never receive a second transform.
 * The clip area clips the scrolling content at that same panel edge. The pinned
 * band paints no flat fill: it hosts an opaque copy of the player backdrop, so
 * queue rows hard-clip under the header while the band reads as transparent.
 */
export const PlaylistInlineView = memo(
  ({
    audio,
    backgroundColor,
    blurhash,
    coverStyle,
    insets,
    isMorphing = false,
    listSlotProps,
    morphProgress,
    onAddToPlaylist,
    playlist,
    playlistMenuComponent,
    scrollY,
    sheetContainerRef,
    styles,
  }: {
    audio: AudioPlayerData
    backgroundColor?: string
    blurhash?: null | string
    coverStyle?: AnimatedStyle<ViewStyle>
    insets: { left: number; right: number; top: number }
    isMorphing?: boolean
    listSlotProps?: MorphSlotProps
    morphProgress: SharedValue<number>
    onAddToPlaylist?: (sermon: AudioPlayerData) => void
    playlist: PlaylistData
    playlistMenuComponent?: PlaylistMenuSlot
    scrollY: SharedValue<number>
    /** Ref of the inline queue container node (web focus handoff). */
    sheetContainerRef?: RefObject<null | ViewInstance>
    styles: ReturnType<typeof createStyles>
  }) => {
    const { handleBandLayout, handleCoverLayout, headerBlockHeight } =
      usePlaylistInlineHeaderHeight()
    const reducedMotion = useReducedMotion()
    const enterStyle = useAnimatedStyle(() => {
      const pose = getListEnterPose(morphProgress.value, reducedMotion)

      return { opacity: pose.opacity, transform: [{ translateY: pose.translateY }] }
    })

    // Each open remounts the list at the top; clear the shared offset so a
    // close-from-scrolled hand-off to the morph layer starts honestly. Pre-paint
    // so the band copy cannot evaluate one frame against a stale offset.
    useLayoutEffect(() => {
      scrollY.value = 0
    }, [scrollY])

    return (
      <View style={playlistInlineRoot(insets)}>
        <View style={playlistInlineStyles.clipArea}>
          <PlaylistInlineList
            scrollY={scrollY}
            playlist={playlist}
            enterStyle={enterStyle}
            currentAudioId={audio.id}
            isListSettled={!isMorphing}
            onAddToPlaylist={onAddToPlaylist}
            headerBlockHeight={headerBlockHeight}
            sheetContainerRef={sheetContainerRef}
            stickyHeader={
              <PlaylistInlineStickyBand
                insets={insets}
                scrollY={scrollY}
                blurhash={blurhash}
                playlist={playlist}
                enterStyle={enterStyle}
                onLayout={handleBandLayout}
                playlistMenuComponent={playlistMenuComponent}
              />
            }
            listHeader={
              <View
                ref={markListFocusExcluded}
                onLayout={handleCoverLayout}
                testID='playlist-inline-cover-block'
              >
                <CompactPlaylistCoverRow
                  audio={audio}
                  styles={styles}
                  blurhash={blurhash}
                  playlist={playlist}
                  coverStyle={coverStyle}
                  enterStyle={enterStyle}
                  showArtwork={!isMorphing}
                  slotProps={listSlotProps}
                  backgroundColor={backgroundColor}
                  onAddToPlaylist={onAddToPlaylist}
                />
              </View>
            }
          />
        </View>
      </View>
    )
  },
)
