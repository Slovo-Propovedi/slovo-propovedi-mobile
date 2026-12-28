import { useMemo, useRef } from 'react'
import { type FlatList, Platform } from 'react-native'
import Animated, { type SharedValue, useAnimatedScrollHandler } from 'react-native-reanimated'
import { type ListeningHistoryEntry } from 'entities/listening-history'
import { type ListFocusScrollHandle, useListFocusRows } from 'shared/lib/list-focus-rows'
import { ListFocusContainer, ListFocusHintChip, useListFocusViewportMeasurement } from 'shared/ui'
import { FULLSCREEN_QUEUE_HINTS } from 'shared/ui/list-focus-container/webHintPresets'
import { createPlaylistInlineScrollHandler } from './createPlaylistInlineScrollHandler'
import { PlayerListScrollbar } from './PlayerListScrollbar'
import { PLAYLIST_INLINE_STICKY_BAND_HEIGHT } from './PlaylistInlineHeader.styles'
import { INLINE_PLAYER_LIST_TUNING } from './playlistInlineListConfig'
import { playlistInlineStyles } from './PlaylistInlineView.styles'
import { useHistoryPageOpenReset } from './useHistoryPageOpenReset'
import { type HistoryListRow, useHistoryPageRowRenderer } from './useHistoryPageRowRenderer'
import { useListScrollbarMetrics } from './useListScrollbarMetrics'

/**
 * Scrollable history rows of the player history page, wired to the shared
 * roving list-focus model (web keyboard and TV D-pad) with the pinned history
 * band above the list and the queue hint chip anchored to the player surface.
 *
 * The list is inverted (chat-style bottom-up): the data stays newest first,
 * and `inverted` anchors index 0 at the visual bottom, so the newest entry sits
 * nearest the queue/transport side, the list opens already at that bottom
 * anchor (offset 0, no initial scroll needed), a downward drag scrolls toward
 * older entries in data order, and an upward pull at the anchor is a list
 * overscroll that the pager gesture can claim to return to the queue. The pinned band lives outside
 * the inverted scroll so it stays at the top of the page instead of flipping
 * with the list. Accessibility trade-off: screen readers, Tab and the D-pad
 * roving order follow data order (newest first), which is now bottom-up
 * visually — Down moves from the newest row toward older rows above it.
 * @param root0 - List props.
 * @param root0.band - Pinned history band element.
 * @param root0.cacheTrigger - Cache-update tick rows react to.
 * @param root0.historyScrollY - Live offset published for the pager gesture.
 * @param root0.isShown - Whether the settled pager shows the history page.
 * @param root0.onPress - Plays the tapped history entry.
 * @param root0.rows - History rows newest first.
 */
export const PlaylistHistoryList = ({
  band,
  cacheTrigger,
  historyScrollY,
  isShown = false,
  onPress,
  rows,
}: {
  band: React.ReactElement
  cacheTrigger: number
  historyScrollY: SharedValue<number>
  isShown?: boolean
  onPress: (entry: ListeningHistoryEntry) => void
  rows: HistoryListRow[]
}) => {
  const listRef = useRef<FlatList<HistoryListRow>>(null)
  const listHandle = useMemo<React.RefObject<ListFocusScrollHandle | null>>(
    () => ({
      current: {
        scrollToIndex: params => listRef.current?.scrollToIndex(params),
        scrollToOffset: params => listRef.current?.scrollToOffset(params),
      },
    }),
    [],
  )
  const { containerProps, getRowFocus, listFocusModel } = useListFocusRows({
    elementCount: rows.length,
    elementsPerRow: 1,
    enableDpadGate: true,
    enableSheetChain: true,
    listRef: listHandle,
  })
  const { onLayout: handleListLayout, viewport } = useListFocusViewportMeasurement()
  const { contentHeight, handleContentSizeChange, handleLayout, viewportHeight } =
    useListScrollbarMetrics(handleListLayout)
  const handleScroll = useAnimatedScrollHandler(
    createPlaylistInlineScrollHandler({ scrollY: historyScrollY }),
  )
  const renderItem = useHistoryPageRowRenderer({ cacheTrigger, getRowFocus, onPress })
  useHistoryPageOpenReset(listRef, historyScrollY)

  return (
    <ListFocusContainer
      viewport={viewport}
      bindings={containerProps}
      style={playlistInlineStyles.listContainer}
    >
      {band}
      <Animated.FlatList
        {...INLINE_PLAYER_LIST_TUNING}
        inverted
        data={rows}
        ref={listRef}
        indicatorStyle='white'
        onScroll={handleScroll}
        renderItem={renderItem}
        onLayout={handleLayout}
        scrollEventThrottle={16}
        keyExtractor={item => item.row.item.id}
        style={playlistInlineStyles.listContainer}
        onContentSizeChange={handleContentSizeChange}
        contentContainerStyle={playlistInlineStyles.listContent}
        showsVerticalScrollIndicator={isShown && Platform.OS !== 'android'}
      />
      {Platform.OS === 'android' && isShown ? (
        <PlayerListScrollbar
          inverted
          scrollY={historyScrollY}
          contentHeight={contentHeight}
          viewportHeight={viewportHeight}
          top={PLAYLIST_INLINE_STICKY_BAND_HEIGHT}
        />
      ) : null}
      <ListFocusHintChip
        clampTarget='player'
        model={listFocusModel}
        webHints={FULLSCREEN_QUEUE_HINTS}
      />
    </ListFocusContainer>
  )
}
