import { useMemo, useRef } from 'react'
import { type FlatList } from 'react-native'
import Animated, { type SharedValue, useAnimatedScrollHandler } from 'react-native-reanimated'
import { type ListeningHistoryEntry } from 'entities/listening-history'
import { type ListFocusScrollHandle, useListFocusRows } from 'shared/lib/list-focus-rows'
import { SCROLLBAR_THUMB_WHITE, useScrollThumbColor } from 'shared/lib/scrollbar-tint'
import { ListFocusContainer, ListFocusHintChip, useListFocusViewportMeasurement } from 'shared/ui'
import { useBarBottomPadding } from 'shared/ui/layout'
import { FULLSCREEN_QUEUE_HINTS } from 'shared/ui/list-focus-container/webHintPresets'
import { getWideHistoryListBottomPadding } from '../../lib/wideQueueFade'
import { createPlaylistInlineScrollHandler } from './createPlaylistInlineScrollHandler'
import { INLINE_PLAYER_LIST_TUNING } from './playlistInlineListConfig'
import { playlistInlineStyles } from './PlaylistInlineView.styles'
import { useHistoryPageOpenReset } from './useHistoryPageOpenReset'
import { type HistoryListRow, useHistoryPageRowRenderer } from './useHistoryPageRowRenderer'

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
 * @param root0.isWide - Whether the history list is the wide side panel.
 * @param root0.onPress - Plays the tapped history entry.
 * @param root0.rows - History rows newest first.
 */
export const PlaylistHistoryList = ({
  band,
  cacheTrigger,
  historyScrollY,
  isShown = false,
  isWide = false,
  onPress,
  rows,
}: {
  band: React.ReactElement
  cacheTrigger: number
  historyScrollY: SharedValue<number>
  isShown?: boolean
  isWide?: boolean
  onPress: (entry: ListeningHistoryEntry) => void
  rows: HistoryListRow[]
}) => {
  const listRef = useRef<FlatList<HistoryListRow>>(null)
  const bottomPadding = useBarBottomPadding()
  // The list is inverted, so the visual bottom air (above the fade band) lives
  // in `paddingTop`; the base `paddingBottom` stays as the visual top air.
  const listContentStyle = isWide
    ? [
        playlistInlineStyles.listContent,
        { paddingTop: getWideHistoryListBottomPadding(bottomPadding) },
      ]
    : playlistInlineStyles.listContent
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
  useScrollThumbColor(listRef, isShown ? SCROLLBAR_THUMB_WHITE : null)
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
        scrollEventThrottle={16}
        onLayout={handleListLayout}
        showsVerticalScrollIndicator={isShown}
        keyExtractor={item => item.row.item.id}
        contentContainerStyle={listContentStyle}
        style={playlistInlineStyles.listContainer}
      />
      <ListFocusHintChip
        clampTarget='player'
        model={listFocusModel}
        webHints={FULLSCREEN_QUEUE_HINTS}
      />
    </ListFocusContainer>
  )
}
