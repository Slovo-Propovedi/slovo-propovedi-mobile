import { useAtom } from '@reatom/npm-react'
import { memo, useMemo, useRef, useState } from 'react'
import { type FlatList, View, type ViewStyle } from 'react-native'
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
import { usePlaylistInlineAutoScroll } from './usePlaylistInlineAutoScroll'
import { usePlaylistInlineKeyboardFocus } from './usePlaylistInlineKeyboardFocus'
import { usePlaylistInlineRowRenderer } from './usePlaylistInlineRowRenderer'
import { usePlaylistInlineScroll } from './usePlaylistInlineScroll'

const INITIAL_NUM_TO_RENDER = 10

/* Cell 0 is the ListHeaderComponent (compact cover); the playlist header is data
   item 0, which VirtualizedList offsets by the header cell into cell 1. */
const STICKY_PLAYLIST_HEADER = [1]

/**
 * Borderless queue list of the inline fullscreen view. An `Animated.FlatList`
 * (the gorhom `BottomSheetFlatList` requires the sheet context) reusing the
 * sheet's row and data/menu builders. The compact cover block is its header
 * component and the playlist header is the native sticky cell, so every piece
 * rides the ONE native scroll offset. Row press plays the sermon and keeps the
 * list open; on web the rows are a roving list-focus surface, on native the gate
 * is absent and every default is preserved.
 * @param root0 - List props (see the inline view's call site).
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
      handleScrollToIndexFailed: handleAutoScrollFailure,
      isUserScrolling,
      scrollToCurrent,
    } = usePlaylistInlineScroll({ currentAudioId, listRef, playlist })
    const { containerProps, getRowFocus, handleScrollToIndexFailed } =
      usePlaylistInlineKeyboardFocus({
        autoScrollFailure: handleAutoScrollFailure,
        isUserScrolling,
        listRef,
        rowCount: playlist.sermons.length,
      })

    // The auto-scroll waits for a real frame and for the morph to land.
    usePlaylistInlineAutoScroll({ isLaidOut, isListSettled, scrollToCurrent })

    const handleScroll = useAnimatedScrollHandler(createPlaylistInlineScrollHandler({ scrollY }))

    const renderItem = usePlaylistInlineRowRenderer({
      buildMenuActions,
      cacheTrigger,
      currentAudioId,
      enterStyle,
      getRowFocus,
      isAudioPlaying,
      playlist,
      stickyHeader,
    })

    return (
      <View
        ref={containerProps.ref}
        style={playlistInlineStyles.list}
        onKeyDown={containerProps.onKeyDown}
      >
        {/* shortcut: no getItemLayout (mixed sticky header + track cells); a far
            scrollToIndex relies on the onScrollToIndexFailed estimate. Revisit if
            long playlists auto-scroll inaccurately. */}
        <Animated.FlatList
          data={rows}
          ref={listRef}
          renderItem={renderItem}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          keyExtractor={queueItemKey}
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
      </View>
    )
  },
)
