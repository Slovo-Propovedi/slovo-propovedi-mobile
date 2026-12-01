import { useCallback } from 'react'
import { ActivityIndicator, StyleSheet } from 'react-native'
import Animated from 'react-native-reanimated'
import { SearchResultsRow, SearchRowSeparator, useSermonPlayback } from 'features/sermon-search'
import { useIsBarCollapseSuspended } from 'features/sermon-search/@x/suspension'
import { type SermonData } from 'entities/sermon'
import { EmptyState } from 'shared/ui'
import { useBarCollapseOnScroll, useScreenChromePadding } from 'shared/ui/layout'
import { INDENTS, useTheme } from 'shared/ui/theme'
import { PreacherListActionRow } from './PreacherListActionRow'
import { PreacherSermonsSkeleton } from './PreacherSermonsSkeleton'

const EMPTY_MESSAGE = 'Проповедей пока нет'
const LOAD_MORE_LABEL = 'Загрузить ещё'
const RETRY_LABEL = 'Повторить загрузку'
const FOOTER_STYLE = { paddingVertical: INDENTS.medium }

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
  const isBarCollapseSuspended = useIsBarCollapseSuspended()
  // Pagination mounts rows above the viewport, so the driver also needs the
  // content-size signal to re-baseline instead of reading the shift as a scroll.
  const { onContentSizeChange, onScroll } = useBarCollapseOnScroll({
    isSuspended: isBarCollapseSuspended,
  })
  // An exhausted auto-continue run can end with hasMore but no rows; an empty
  // list cannot scroll, so onEndReached would never reach the remaining pages.
  const showManualLoadMore = hasMore && !isLoading && items.length === 0

  const renderItem = useCallback(
    ({ item }: { item: SermonData }) => (
      <SearchResultsRow sermon={item} inHistory={false} onPress={onSermonPress} />
    ),
    [onSermonPress],
  )

  return (
    <>
      <Animated.FlatList
        data={items}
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
    </>
  )
}

const styles = StyleSheet.create({
  content: { flexGrow: 1 },
})
