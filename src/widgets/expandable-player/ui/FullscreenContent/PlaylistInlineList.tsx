import { useAtom } from '@reatom/npm-react'
import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { type FlatList, type ViewStyle } from 'react-native'
import Animated, {
  type AnimatedStyle,
  type SharedValue,
  useAnimatedScrollHandler,
} from 'react-native-reanimated'
import { useHistoryProgressMap } from 'entities/listening-history'
import { cacheUpdateTriggerAtom } from 'entities/offline-cache'
import { isPlayingAtom } from 'entities/player'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { useSheetMenuActions } from '../PlaylistBottomSheet/useSheetMenuActions'
import { createPlaylistInlineScrollHandler } from './createPlaylistInlineScrollHandler'
import { playlistInlineListContent, playlistInlineStyles } from './PlaylistInlineView.styles'
import { buildQueueItems, type QueueItem, queueItemKey } from './playlistQueueData'
import { usePlaylistInlineRowRenderer } from './usePlaylistInlineRowRenderer'
import { usePlaylistInlineScroll } from './usePlaylistInlineScroll'

const INITIAL_NUM_TO_RENDER = 10

// Cell 0 is the ListHeaderComponent (compact cover); the playlist header is
// data item 0, which VirtualizedList offsets by the header cell into cell 1.
const STICKY_PLAYLIST_HEADER = [1]

const keyExtractor = (item: QueueItem) => queueItemKey(item)

/**
 * Borderless queue list of the inline fullscreen view. An `Animated.FlatList`
 * (the gorhom `BottomSheetFlatList` requires the sheet context) reusing the
 * sheet's row and data/menu builders. The compact cover block is its header
 * component and the playlist header is the native sticky cell, so every piece
 * rides the ONE native scroll offset — no per-frame transforms. Row press plays
 * the sermon and keeps the list open.
 * @param root0 - List props.
 * @param root0.currentAudioId - Current sermon id for the now-playing row.
 * @param root0.enterStyle - Morph enter pose shared by the queue rows.
 * @param root0.isListSettled - Whether the morph has settled on the list side; the
 * auto-scroll waits for it so the jump never fights the in-flight transition.
 * @param root0.listHeader - Compact cover block rendered as the non-sticky header.
 * @param root0.onAddToPlaylist - Opens the add-to-playlist modal from row menus.
 * @param root0.playlist - Queue rendered as rows.
 * @param root0.scrollY - Shared list offset consumed by the close morph hand-off.
 * @param root0.stickyHeader - Prebuilt playlist header cell pinned at the panel edge.
 */
export const PlaylistInlineList = memo(
  ({
    currentAudioId,
    enterStyle,
    isListSettled = true,
    listHeader,
    onAddToPlaylist,
    playlist,
    scrollY,
    stickyHeader,
  }: {
    currentAudioId?: string
    enterStyle?: AnimatedStyle<ViewStyle>
    isListSettled?: boolean
    listHeader?: React.ReactElement
    onAddToPlaylist?: (sermon: AudioPlayerData) => void
    playlist: PlaylistData
    scrollY: SharedValue<number>
    stickyHeader: React.ReactElement
  }) => {
    const [isAudioPlaying] = useAtom(isPlayingAtom)
    const [cacheTrigger] = useAtom(cacheUpdateTriggerAtom)
    const [isLaidOut, setIsLaidOut] = useState(false)
    const progressMap = useHistoryProgressMap()
    const listRef = useRef<FlatList<QueueItem>>(null)
    const rows = useMemo(() => buildQueueItems(playlist), [playlist])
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
      enterStyle,
      isAudioPlaying,
      playlist,
      scrollY,
      stickyHeader,
    })

    return (
      // shortcut: no getItemLayout (mixed sticky header + track cells); a far
      // scrollToIndex relies on the onScrollToIndexFailed estimate. Revisit if
      // long playlists auto-scroll inaccurately.
      <Animated.FlatList
        data={rows}
        ref={listRef}
        renderItem={renderItem}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        keyExtractor={keyExtractor}
        onScrollEndDrag={handleDragEnd}
        ListHeaderComponent={listHeader}
        style={playlistInlineStyles.list}
        onScrollBeginDrag={handleDragStart}
        onLayout={() => setIsLaidOut(true)}
        onMomentumScrollEnd={handleMomentumEnd}
        initialNumToRender={INITIAL_NUM_TO_RENDER}
        onMomentumScrollBegin={handleMomentumStart}
        stickyHeaderIndices={STICKY_PLAYLIST_HEADER}
        onScrollToIndexFailed={handleScrollToIndexFailed}
        contentContainerStyle={playlistInlineListContent}
      />
    )
  },
)
