import { useAtom } from '@reatom/npm-react'
import { memo, useMemo, useRef } from 'react'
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
import { ListFocusContainer, ListFocusHintChip } from 'shared/ui'
import { useSheetMenuActions } from '../PlaylistBottomSheet/useSheetMenuActions'
import { createPlaylistInlineScrollHandler } from './createPlaylistInlineScrollHandler'
import { INITIAL_NUM_TO_RENDER, STICKY_PLAYLIST_HEADER } from './playlistInlineListConfig'
import { playlistInlineListContent, playlistInlineStyles } from './PlaylistInlineView.styles'
import { buildQueueItems, type QueueItem, queueItemKey } from './playlistQueueData'
import { usePlaylistSheetFocus } from './playlistSheetFocusContext'
import { usePlaylistInlineAutoScroll } from './usePlaylistInlineAutoScroll'
import { usePlaylistInlineKeyboardFocus } from './usePlaylistInlineKeyboardFocus'
import { usePlaylistInlineListLayout } from './usePlaylistInlineListLayout'
import { usePlaylistInlineRowRenderer } from './usePlaylistInlineRowRenderer'
import { usePlaylistInlineScroll } from './usePlaylistInlineScroll'

/**
 * Borderless queue list of the inline fullscreen view. An `Animated.FlatList`
 * reuses the sheet's row and data/menu builders; the compact cover block is its
 * header and the playlist header is its native sticky cell. On TV the container
 * is the entry target with chips/trap, opening requests its focus, and Back
 * restores focus to the playlist toggle. Phones and web keep every default.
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
    const { handleListLayout, isLaidOut, viewport: listViewport } = usePlaylistInlineListLayout()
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
    const { containerProps, getRowFocus, handleScrollToIndexFailed, listFocusModel } =
      usePlaylistInlineKeyboardFocus({
        autoScrollFailure: handleAutoScrollFailure,
        isUserScrolling,
        listRef,
        rowCount: playlist.sermons.length,
      })

    // The auto-scroll waits for a real frame and for the morph to land.
    usePlaylistInlineAutoScroll({ isLaidOut, isListSettled, scrollToCurrent })

    const handleScroll = useAnimatedScrollHandler(createPlaylistInlineScrollHandler({ scrollY }))
    const sheetFocus = usePlaylistSheetFocus()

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
      <ListFocusContainer
        viewport={listViewport}
        bindings={containerProps}
        requestFocus={isListSettled}
        style={playlistInlineStyles.listContainer}
        onRestoreFocus={sheetFocus?.requestToggleFocus}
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
          onLayout={handleListLayout}
          onScrollEndDrag={handleDragEnd}
          ListHeaderComponent={listHeader}
          onScrollBeginDrag={handleDragStart}
          onMomentumScrollEnd={handleMomentumEnd}
          initialNumToRender={INITIAL_NUM_TO_RENDER}
          onMomentumScrollBegin={handleMomentumStart}
          stickyHeaderIndices={STICKY_PLAYLIST_HEADER}
          onScrollToIndexFailed={handleScrollToIndexFailed}
          contentContainerStyle={playlistInlineListContent}
        />
        <ListFocusHintChip model={listFocusModel} />
      </ListFocusContainer>
    )
  },
)
