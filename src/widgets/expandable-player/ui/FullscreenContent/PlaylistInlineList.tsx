import { useAtom } from '@reatom/npm-react'
import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { type FlatList, type ViewStyle } from 'react-native'
import Animated, {
  type AnimatedStyle,
  type SharedValue,
  useAnimatedScrollHandler,
  useSharedValue,
} from 'react-native-reanimated'
import { useHistoryProgressMap } from 'entities/listening-history'
import { cacheUpdateTriggerAtom } from 'entities/offline-cache'
import { isPlayingAtom } from 'entities/player'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import {
  buildPlaylistTrackRows,
  type TrackListItemData,
} from '../PlaylistBottomSheet/buildPlaylistTrackRows'
import { useSheetMenuActions } from '../PlaylistBottomSheet/useSheetMenuActions'
import { createPlaylistInlineScrollHandler } from './createPlaylistInlineScrollHandler'
import { createPlaylistInlineRowLayout } from './playlistInlineRowLayout'
import { playlistInlineListContent, playlistInlineStyles } from './PlaylistInlineView.styles'
import { usePlaylistInlineRowRenderer } from './usePlaylistInlineRowRenderer'
import { usePlaylistInlineScroll } from './usePlaylistInlineScroll'

const INITIAL_NUM_TO_RENDER = 10

const keyExtractor = (item: TrackListItemData) => item.id

/**
 * Borderless queue list of the inline fullscreen view. An `Animated.FlatList` —
 * the gorhom `BottomSheetFlatList` requires the sheet context — reusing the
 * sheet's row and data/menu builders. It is the scroll driver of the list mode:
 * every offset lands in `scrollY` on the UI thread, hiding the compact row. Its
 * frame starts at the fixed playlist header, and the native scroll view clips
 * rows there, so content can never render above the header. Row press plays the
 * sermon and keeps the list open.
 * @param root0 - List props.
 * @param root0.currentAudioId - Current sermon id for the now-playing row.
 * @param root0.isListSettled - Whether the morph has settled on the list side; the
 * auto-scroll waits for it so the jump never fights the in-flight transition.
 * @param root0.onAddToPlaylist - Opens the add-to-playlist modal from row menus.
 * @param root0.playlist - Queue rendered as rows.
 * @param root0.scrollY - Shared vertical offset driving the compact-row hide.
 */
export const PlaylistInlineList = memo(
  ({
    currentAudioId,
    isListSettled = true,
    onAddToPlaylist,
    playlist,
    scrollY,
    style,
  }: {
    currentAudioId?: string
    isListSettled?: boolean
    onAddToPlaylist?: (sermon: AudioPlayerData) => void
    playlist: PlaylistData
    scrollY: SharedValue<number>
    style?: AnimatedStyle<ViewStyle>
  }) => {
    const [isAudioPlaying] = useAtom(isPlayingAtom)
    const [cacheTrigger] = useAtom(cacheUpdateTriggerAtom)
    const [isLaidOut, setIsLaidOut] = useState(false)
    const progressMap = useHistoryProgressMap()
    const listRef = useRef<FlatList<TrackListItemData>>(null)
    const viewportHeight = useSharedValue(0)
    const rows = useMemo(() => buildPlaylistTrackRows(playlist), [playlist])
    const buildMenuActions = useSheetMenuActions(playlist, progressMap, onAddToPlaylist)
    const {
      handleDragEnd,
      handleDragStart,
      handleMomentumEnd,
      handleMomentumStart,
      handleScrollToIndexFailed,
      scrollToCurrent,
    } = usePlaylistInlineScroll({ currentAudioId, listRef, playlist })

    // The auto-scroll fires once both halves are true: the list has a real frame
    // and the morph flight is over. An already-open queue remounts settled, so
    // its first layout is enough; an opening one waits for the flight to land.
    useEffect(() => {
      if (!isLaidOut || !isListSettled) return
      scrollToCurrent()
    }, [isLaidOut, isListSettled, scrollToCurrent])

    const handleScroll = useAnimatedScrollHandler(createPlaylistInlineScrollHandler({ scrollY }))

    const renderItem = usePlaylistInlineRowRenderer({
      buildMenuActions,
      cacheTrigger,
      currentAudioId,
      isAudioPlaying,
      playlist,
      scrollY,
      viewportHeight,
    })

    const getItemLayout = useMemo(() => createPlaylistInlineRowLayout(), [])

    return (
      <Animated.FlatList
        data={rows}
        ref={listRef}
        renderItem={renderItem}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        keyExtractor={keyExtractor}
        getItemLayout={getItemLayout}
        onScrollEndDrag={handleDragEnd}
        onScrollBeginDrag={handleDragStart}
        onMomentumScrollEnd={handleMomentumEnd}
        style={[playlistInlineStyles.list, style]}
        initialNumToRender={INITIAL_NUM_TO_RENDER}
        onMomentumScrollBegin={handleMomentumStart}
        onScrollToIndexFailed={handleScrollToIndexFailed}
        contentContainerStyle={playlistInlineListContent}
        onLayout={event => {
          viewportHeight.value = event.nativeEvent.layout.height
          setIsLaidOut(true)
        }}
      />
    )
  },
)
