import { useCallback, useRef } from 'react'
import { ActivityIndicator, type FlatList, StyleSheet, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { SearchResultsRow, SearchRowSeparator, useSermonPlayback } from 'features/sermon-search'
import { useIsBarCollapseSuspended } from 'features/sermon-search/@x/suspension'
import { type SermonData } from 'entities/sermon'
import { useListFocusRows } from 'shared/lib/list-focus-rows'
import { useThemedScrollThumbColor } from 'shared/lib/scrollbar-tint'
import { EmptyState, webScrollHostProps } from 'shared/ui'
import { useBarCollapseOnScroll, useScreenChromePadding } from 'shared/ui/layout'
import { INDENTS, useTheme } from 'shared/ui/theme'
import { PreacherListActionRow } from './PreacherListActionRow'
import { PreacherSermonsSkeleton } from './PreacherSermonsSkeleton'

const EMPTY_MESSAGE = 'Проповедей пока нет'
const LOAD_MORE_LABEL = 'Загрузить ещё'
const RETRY_LABEL = 'Повторить загрузку'
const FOOTER_STYLE = { paddingVertical: INDENTS.medium }
// Every sermon row has two roving stops: the row itself and its ⋯ menu.
const STOPS_PER_ROW = 2

export const PreacherSermonsList = ({
  hasMore,
  isLoading,
  isLoadingMore,
  items,
  loadMore,
  loadMoreFailed,
}: {
  hasMore: boolean
  isLoading: boolean
  isLoadingMore: boolean
  items: SermonData[]
  loadMore: () => Promise<void>
  loadMoreFailed: boolean
}) => {
  const { currentTheme } = useTheme()
  const { bottomChromeHeight } = useScreenChromePadding()
  const { modal, onSermonPress } = useSermonPlayback()
  useIsBarCollapseSuspended()
  // Pagination mounts rows above the viewport, so the driver also needs the
  // content-size signal to re-baseline instead of reading the shift as a scroll.
  const { onContentSizeChange, onScroll } = useBarCollapseOnScroll()
  const listRef = useRef<FlatList<SermonData>>(null)
  useThemedScrollThumbColor(listRef)
  const { containerProps, getRowFocus } = useListFocusRows({
    elementCount: items.length * STOPS_PER_ROW,
    elementsPerRow: STOPS_PER_ROW,
    listRef,
  })
  // An exhausted auto-continue run can end with hasMore but no rows; an empty
  // list cannot scroll, so onEndReached would never reach the remaining pages.
  const showManualLoadMore = hasMore && !isLoading && items.length === 0

  const renderItem = useCallback(
    ({ index, item }: { index: number; item: SermonData }) => (
      <SearchResultsRow
        sermon={item}
        inHistory={false}
        onPress={onSermonPress}
        listFocus={getRowFocus(index)}
      />
    ),
    [getRowFocus, onSermonPress],
  )

  return (
    <View style={styles.container} {...containerProps}>
      <Animated.FlatList
        {...webScrollHostProps()}
        data={items}
        ref={listRef}
        onScroll={onScroll}
        renderItem={renderItem}
        scrollEventThrottle={16}
        onEndReachedThreshold={0.4}
        keyExtractor={item => item.id}
        onContentSizeChange={onContentSizeChange}
        ItemSeparatorComponent={SearchRowSeparator}
        onEndReached={() => {
          if (hasMore && !isLoadingMore) void loadMore()
        }}
        contentContainerStyle={[
          styles.content,
          {
            borderTopColor: currentTheme.surface,
            borderTopWidth: StyleSheet.hairlineWidth,
            paddingBottom: bottomChromeHeight,
          },
        ]}
        ListFooterComponent={
          isLoadingMore ? (
            <ActivityIndicator style={FOOTER_STYLE} />
          ) : loadMoreFailed ? (
            <PreacherListActionRow label={RETRY_LABEL} onPress={() => void loadMore()} />
          ) : undefined
        }
        ListEmptyComponent={
          isLoading ? (
            <PreacherSermonsSkeleton />
          ) : showManualLoadMore ? (
            <PreacherListActionRow label={LOAD_MORE_LABEL} onPress={() => void loadMore()} />
          ) : (
            <EmptyState message={EMPTY_MESSAGE} />
          )
        }
      />
      {modal}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flexGrow: 1 },
})
