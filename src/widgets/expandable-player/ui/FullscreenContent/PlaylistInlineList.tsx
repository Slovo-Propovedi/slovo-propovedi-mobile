import { useAtom } from '@reatom/npm-react'
import { memo, useMemo, useRef } from 'react'
import { type FlatList, Platform } from 'react-native'
import { useAnimatedScrollHandler } from 'react-native-reanimated'
import { useHistoryProgressMap } from 'entities/listening-history'
import { cacheUpdateTriggerAtom } from 'entities/offline-cache'
import { useListScrollEnabled } from 'shared/lib/list-focus-rows'
import { ListFocusContainer } from 'shared/ui'
import { useSheetMenuActions } from '../PlaylistBottomSheet/useSheetMenuActions'
import { createPlaylistInlineScrollHandler } from './createPlaylistInlineScrollHandler'
import { PlayerListScrollbar } from './PlayerListScrollbar'
import { PlaylistInlineFlatList } from './PlaylistInlineFlatList'
import { PlaylistInlineHintChip } from './PlaylistInlineHintChip'
import { type PlaylistInlineListProps } from './PlaylistInlineListProps'
import { playlistInlineStyles } from './PlaylistInlineView.styles'
import { buildQueueItems, QUEUE_HEADER_ITEMS, type QueueItem } from './playlistQueueData'
import { useListScrollbarMetrics } from './useListScrollbarMetrics'
import { usePlaylistInlineExitScroll } from './usePlaylistInlineExitScroll'
import { usePlaylistInlineKeyboardFocus } from './usePlaylistInlineKeyboardFocus'
import { usePlaylistInlineListLayout } from './usePlaylistInlineListLayout'
import { usePlaylistInlineOpenReset } from './usePlaylistInlineOpenReset'
import { usePlaylistInlineRowRenderer } from './usePlaylistInlineRowRenderer'
import { usePlaylistInlineScrollGuards } from './usePlaylistInlineScrollGuards'
import { useQueuePageReturnReset } from './useQueuePageReturnReset'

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
    isCascadeOpen = false,
    isListSettled = true,
    isOpen = false,
    isQueueActive = true,
    listHeader,
    onAddToPlaylist,
    playlist,
    scrollY,
    sheetContainerRef,
    stickyHeader,
  }: PlaylistInlineListProps) => {
    const [cacheTrigger] = useAtom(cacheUpdateTriggerAtom)
    const { handleListLayout, viewport } = usePlaylistInlineListLayout(headerBlockHeight)
    const isScrollbarShown = isOpen && isListSettled
    const { contentHeight, handleContentSizeChange, handleLayout, viewportHeight } =
      useListScrollbarMetrics(handleListLayout)
    const progressMap = useHistoryProgressMap()
    const listRef = useRef<FlatList<QueueItem>>(null)
    const rows = useMemo(
      () => buildQueueItems(playlist, currentAudioId),
      [currentAudioId, playlist],
    )
    const buildMenuActions = useSheetMenuActions(playlist, progressMap, onAddToPlaylist)
    const {
      handleDragEnd,
      handleDragStart,
      handleMomentumEnd,
      handleMomentumStart,
      isUserScrolling,
    } = usePlaylistInlineScrollGuards()
    const { containerProps, getRowFocus, handleScrollToIndexFailed, listFocusModel } =
      usePlaylistInlineKeyboardFocus({
        isUserScrolling,
        listRef,
        rowCount: rows.length - QUEUE_HEADER_ITEMS,
        sheetContainerRef,
      })

    usePlaylistInlineExitScroll(listFocusModel, listRef)
    useQueuePageReturnReset(listRef, scrollY)
    usePlaylistInlineOpenReset(listRef, scrollY, isOpen)
    const listScrollEnabled = useListScrollEnabled(listFocusModel)
    const handleScroll = useAnimatedScrollHandler(createPlaylistInlineScrollHandler({ scrollY }))

    const renderItem = usePlaylistInlineRowRenderer({
      buildMenuActions,
      cacheTrigger,
      enterStyle,
      getRowFocus,
      isCascadeOpen,
      isQueueActive,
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
            long playlists rove-scroll inaccurately. */}
        <PlaylistInlineFlatList
          data={rows}
          listRef={listRef}
          renderItem={renderItem}
          onScroll={handleScroll}
          listHeader={listHeader}
          onLayout={handleLayout}
          isCascadeOpen={isCascadeOpen}
          onScrollEndDrag={handleDragEnd}
          scrollEnabled={listScrollEnabled}
          isScrollbarShown={isScrollbarShown}
          onScrollBeginDrag={handleDragStart}
          onMomentumScrollEnd={handleMomentumEnd}
          onMomentumScrollBegin={handleMomentumStart}
          onContentSizeChange={handleContentSizeChange}
          onScrollToIndexFailed={handleScrollToIndexFailed}
        />
        {Platform.OS === 'android' && isScrollbarShown ? (
          <PlayerListScrollbar
            scrollY={scrollY}
            contentHeight={contentHeight}
            viewportHeight={viewportHeight}
          />
        ) : null}
        <PlaylistInlineHintChip model={listFocusModel} />
      </ListFocusContainer>
    )
  },
)
