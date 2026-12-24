import { useMemo, useRef } from 'react'
import { type FlatList } from 'react-native'
import Animated, { type SharedValue, useAnimatedScrollHandler } from 'react-native-reanimated'
import { type ListeningHistoryEntry } from 'entities/listening-history'
import { type ListFocusScrollHandle, useListFocusRows } from 'shared/lib/list-focus-rows'
import { ListFocusContainer, ListFocusHintChip, useListFocusViewportMeasurement } from 'shared/ui'
import { FULLSCREEN_QUEUE_HINTS } from 'shared/ui/list-focus-container/webHintPresets'
import { createPlaylistInlineScrollHandler } from './createPlaylistInlineScrollHandler'
import { playlistInlineStyles } from './PlaylistInlineView.styles'
import { type HistoryListRow, useHistoryPageRowRenderer } from './useHistoryPageRowRenderer'

/**
 * Scrollable history rows of the player history page, wired to the shared
 * roving list-focus model (web keyboard and TV D-pad) with the sticky band as
 * its list header and the queue hint chip anchored to the player surface.
 * @param root0 - List props.
 * @param root0.band - Sticky history band element.
 * @param root0.cacheTrigger - Cache-update tick rows react to.
 * @param root0.historyScrollY - Live offset published for the pager gesture.
 * @param root0.onPress - Plays the tapped history entry.
 * @param root0.rows - History rows newest first.
 */
export const PlaylistHistoryList = ({
  band,
  cacheTrigger,
  historyScrollY,
  onPress,
  rows,
}: {
  band: React.ReactElement
  cacheTrigger: number
  historyScrollY: SharedValue<number>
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
  const handleScroll = useAnimatedScrollHandler(
    createPlaylistInlineScrollHandler({ scrollY: historyScrollY }),
  )
  const renderItem = useHistoryPageRowRenderer({ cacheTrigger, getRowFocus, onPress })

  return (
    <ListFocusContainer
      viewport={viewport}
      bindings={containerProps}
      style={playlistInlineStyles.listContainer}
    >
      <Animated.FlatList
        data={rows}
        ref={listRef}
        onScroll={handleScroll}
        renderItem={renderItem}
        scrollEventThrottle={16}
        stickyHeaderIndices={[0]}
        ListHeaderComponent={band}
        onLayout={handleListLayout}
        keyExtractor={item => item.row.item.id}
        contentContainerStyle={playlistInlineStyles.listContent}
      />
      <ListFocusHintChip
        clampTarget='player'
        model={listFocusModel}
        webHints={FULLSCREEN_QUEUE_HINTS}
      />
    </ListFocusContainer>
  )
}
