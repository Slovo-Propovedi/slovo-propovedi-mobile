import { type FlatList, type FlatListProps, Platform } from 'react-native'
import Animated from 'react-native-reanimated'
import { webNoFocusOutlineStyle } from 'shared/ui'
import { INITIAL_NUM_TO_RENDER, STICKY_PLAYLIST_HEADER } from './playlistInlineListConfig'
import { playlistInlineListContent } from './PlaylistInlineView.styles'
import { type QueueItem, queueItemKey } from './playlistQueueData'

// Web: browsers make a scrollable container keyboard-focusable, so the queue
// scroll host would become an invisible Tab stop between the header tour
// button and the cover chrome. The host leaves the Tab order and drops its UA
// outline; platform is read at call time so the web-only branch is observable.
const webHostProps = (): Pick<FlatListProps<QueueItem>, 'style' | 'tabIndex'> =>
  Platform.OS === 'web' ? { style: webNoFocusOutlineStyle, tabIndex: -1 } : {}

/**
 * FlatList of the inline fullscreen queue: keeps the shared queue list config
 * and the web scroll-host guard out of the queue container component.
 * @param props - Queue list props and the player list handle.
 * @param props.data - Queue rows.
 * @param props.listHeader - Compact cover cell rendered above the rows.
 * @param props.listRef - Player list handle used by scroll/focus wiring.
 * @param props.onLayout - List layout handler.
 * @param props.onMomentumScrollBegin - Momentum scroll start handler.
 * @param props.onMomentumScrollEnd - Momentum scroll end handler.
 * @param props.onScroll - Shared animated scroll handler.
 * @param props.onScrollBeginDrag - Drag start handler.
 * @param props.onScrollEndDrag - Drag end handler.
 * @param props.onScrollToIndexFailed - Scroll-to-index retry handler.
 * @param props.renderItem - Queue row renderer.
 * @param props.scrollEnabled - Whether the queue can scroll.
 */
export const PlaylistInlineFlatList = ({
  data,
  listHeader,
  listRef,
  onLayout,
  onMomentumScrollBegin,
  onMomentumScrollEnd,
  onScroll,
  onScrollBeginDrag,
  onScrollEndDrag,
  onScrollToIndexFailed,
  renderItem,
  scrollEnabled,
}: {
  data: QueueItem[]
  listHeader?: React.ReactElement
  listRef: React.RefObject<FlatList<QueueItem> | null>
  onLayout: FlatListProps<QueueItem>['onLayout']
  onMomentumScrollBegin: FlatListProps<QueueItem>['onMomentumScrollBegin']
  onMomentumScrollEnd: FlatListProps<QueueItem>['onMomentumScrollEnd']
  onScroll: FlatListProps<QueueItem>['onScroll']
  onScrollBeginDrag: FlatListProps<QueueItem>['onScrollBeginDrag']
  onScrollEndDrag: FlatListProps<QueueItem>['onScrollEndDrag']
  onScrollToIndexFailed: FlatListProps<QueueItem>['onScrollToIndexFailed']
  renderItem: FlatListProps<QueueItem>['renderItem']
  scrollEnabled: boolean
}) => (
  <Animated.FlatList
    {...webHostProps()}
    data={data}
    ref={listRef}
    onScroll={onScroll}
    onLayout={onLayout}
    renderItem={renderItem}
    scrollEventThrottle={16}
    keyExtractor={queueItemKey}
    scrollEnabled={scrollEnabled}
    ListHeaderComponent={listHeader}
    onScrollEndDrag={onScrollEndDrag}
    onScrollBeginDrag={onScrollBeginDrag}
    onMomentumScrollEnd={onMomentumScrollEnd}
    initialNumToRender={INITIAL_NUM_TO_RENDER}
    stickyHeaderIndices={STICKY_PLAYLIST_HEADER}
    onMomentumScrollBegin={onMomentumScrollBegin}
    onScrollToIndexFailed={onScrollToIndexFailed}
    contentContainerStyle={playlistInlineListContent}
  />
)
