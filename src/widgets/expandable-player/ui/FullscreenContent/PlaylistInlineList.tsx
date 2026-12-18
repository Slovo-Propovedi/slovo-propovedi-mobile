import { useAtom } from '@reatom/npm-react'
import { memo, type RefObject, useMemo, useRef } from 'react'
import { type FlatList, type ViewInstance, type ViewStyle } from 'react-native'
import {
  type AnimatedStyle,
  type SharedValue,
  useAnimatedScrollHandler,
} from 'react-native-reanimated'
import { useHistoryProgressMap } from 'entities/listening-history'
import { cacheUpdateTriggerAtom } from 'entities/offline-cache'
import { isPlayingAtom } from 'entities/player'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { useListScrollEnabled } from 'shared/lib/list-focus-rows'
import { FULLSCREEN_QUEUE_HINTS, ListFocusContainer, ListFocusHintChip } from 'shared/ui'
import { useSheetMenuActions } from '../PlaylistBottomSheet/useSheetMenuActions'
import { createPlaylistInlineScrollHandler } from './createPlaylistInlineScrollHandler'
import { PlaylistInlineFlatList } from './PlaylistInlineFlatList'
import { playlistInlineStyles } from './PlaylistInlineView.styles'
import { buildQueueItems, type QueueItem } from './playlistQueueData'
import { usePlaylistInlineAutoScroll } from './usePlaylistInlineAutoScroll'
import { usePlaylistInlineExitScroll } from './usePlaylistInlineExitScroll'
import { usePlaylistInlineKeyboardFocus } from './usePlaylistInlineKeyboardFocus'
import { usePlaylistInlineListLayout } from './usePlaylistInlineListLayout'
import { usePlaylistInlineRowRenderer } from './usePlaylistInlineRowRenderer'
import { usePlaylistInlineScroll } from './usePlaylistInlineScroll'

/**
 * Borderless queue list of the inline fullscreen view: the compact cover and
 * playlist header are its header cells; on TV the focus container is the entry
 * target with the measured viewport, and Back leaves the rows to it.
 */
export const PlaylistInlineList = memo(
  ({
    currentAudioId,
    enterStyle,
    headerBlockHeight = 0,
    isListSettled = true,
    listHeader,
    onAddToPlaylist,
    playlist,
    scrollY,
    sheetContainerRef,
    stickyHeader,
  }: {
    currentAudioId?: string
    enterStyle?: AnimatedStyle<ViewStyle>
    headerBlockHeight?: number
    isListSettled?: boolean
    listHeader?: React.ReactElement
    onAddToPlaylist?: (sermon: AudioPlayerData) => void
    playlist: PlaylistData
    scrollY: SharedValue<number>
    /** Ref of the inline queue container node (web focus handoff). */
    sheetContainerRef?: RefObject<null | ViewInstance>
    stickyHeader: React.ReactElement
  }) => {
    const [isAudioPlaying] = useAtom(isPlayingAtom)
    const [cacheTrigger] = useAtom(cacheUpdateTriggerAtom)
    const { handleListLayout, isLaidOut, viewport } = usePlaylistInlineListLayout(headerBlockHeight)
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
        sheetContainerRef,
      })

    // The auto-scroll waits for a real frame and for the morph to land.
    usePlaylistInlineAutoScroll({ isLaidOut, isListSettled, scrollToCurrent })
    usePlaylistInlineExitScroll(listFocusModel, listRef)
    const listScrollEnabled = useListScrollEnabled(listFocusModel)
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
      <ListFocusContainer
        viewport={viewport}
        registerSheetListTarget
        bindings={containerProps}
        requestFocus={isListSettled}
        style={playlistInlineStyles.listContainer}
      >
        {/* shortcut: no getItemLayout (mixed sticky header + track cells); a far
            scrollToIndex relies on the onScrollToIndexFailed estimate. Revisit if
            long playlists auto-scroll inaccurately. */}
        <PlaylistInlineFlatList
          data={rows}
          listRef={listRef}
          renderItem={renderItem}
          onScroll={handleScroll}
          listHeader={listHeader}
          onLayout={handleListLayout}
          onScrollEndDrag={handleDragEnd}
          scrollEnabled={listScrollEnabled}
          onScrollBeginDrag={handleDragStart}
          onMomentumScrollEnd={handleMomentumEnd}
          onMomentumScrollBegin={handleMomentumStart}
          onScrollToIndexFailed={handleScrollToIndexFailed}
        />
        <ListFocusHintChip model={listFocusModel} webHints={FULLSCREEN_QUEUE_HINTS} />
      </ListFocusContainer>
    )
  },
)
