import { type FlatList, type FlatListProps, Platform } from 'react-native'
import Animated from 'react-native-reanimated'
import { webScrollHostProps } from 'shared/ui'
import { getInlinePlayerListTuning, STICKY_PLAYLIST_HEADER } from './playlistInlineListConfig'
import { playlistInlineListContent } from './PlaylistInlineView.styles'
import { type QueueItem, queueItemKey } from './playlistQueueData'

const webHostProps = (): Pick<FlatListProps<QueueItem>, 'style' | 'tabIndex'> =>
  webScrollHostProps()

/**
 * FlatList of the inline fullscreen queue: keeps the shared queue list config
 * and the web scroll-host guard out of the queue container component.
 * @param props - Queue list props and the player list handle.
 * @param props.data - Queue rows.
 * @param props.listHeader - Compact cover cell rendered above the rows.
 * @param props.listRef - Player list handle used by scroll/focus wiring.
 * @param props.isScrollbarShown - Whether the queue surface is actually shown.
 * @param props.onContentSizeChange - Content height measurement handler.
 * @param props.onLayout - List layout handler.
 * @param props.onMomentumScrollBegin - Momentum scroll start handler.
 * @param props.onMomentumScrollEnd - Momentum scroll end handler.
 * @param props.onScroll - Shared animated scroll handler.
 * @param props.onScrollBeginDrag - Drag start handler.
 * @param props.onScrollEndDrag - Drag end handler.
 * @param props.onScrollToIndexFailed - Scroll-to-index retry handler.
 * @param props.renderItem - Queue row renderer.
 * @param props.isCascadeOpen - Cold open renders a small first batch.
 * @param props.scrollEnabled - Whether the queue can scroll.
 */
export const PlaylistInlineFlatList = ({
  data,
  isCascadeOpen = false,
  isScrollbarShown = false,
  listHeader,
  listRef,
  onContentSizeChange,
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
  isCascadeOpen?: boolean
  isScrollbarShown?: boolean
  listHeader?: React.ReactElement
  listRef: React.RefObject<FlatList<QueueItem> | null>
  onContentSizeChange: (width: number, height: number) => void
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
    {...getInlinePlayerListTuning(isCascadeOpen)}
    data={data}
    ref={listRef}
    onScroll={onScroll}
    onLayout={onLayout}
    indicatorStyle='white'
    renderItem={renderItem}
    scrollEventThrottle={16}
    keyExtractor={queueItemKey}
    scrollEnabled={scrollEnabled}
    ListHeaderComponent={listHeader}
    onScrollEndDrag={onScrollEndDrag}
    onScrollBeginDrag={onScrollBeginDrag}
    onContentSizeChange={onContentSizeChange}
    onMomentumScrollEnd={onMomentumScrollEnd}
    stickyHeaderIndices={STICKY_PLAYLIST_HEADER}
    onMomentumScrollBegin={onMomentumScrollBegin}
    onScrollToIndexFailed={onScrollToIndexFailed}
    contentContainerStyle={playlistInlineListContent}
    showsVerticalScrollIndicator={isScrollbarShown && Platform.OS !== 'android'}
  />
)
