import { useRouter } from 'expo-router'
import { FlatList, View } from 'react-native'
import { type APITypes } from 'shared/api'
import {
  BLUR_TARGET_ROUTES,
  BlurBackdrop,
  createRefreshControl,
  PullToRefresh,
  WideTopActions,
} from 'shared/ui'
import { FormFieldScrollProvider, useKeyboardFieldScroll } from 'shared/ui/form'
import { INSET_SYNC_TOP_LEFT_RIGHT_EDGES, InsetSyncView } from 'shared/ui/inset-sync'
import { useIsWideLayout, useScreenChromePadding } from 'shared/ui/layout'
import { INDENTS, useTheme } from 'shared/ui/theme'
import { useAdminSermons } from '../lib/useAdminSermons'
import { useAdminSermonsListFocus } from '../lib/useAdminSermonsListFocus'
import { AdminSermonRow } from './AdminSermonRow'
import { AdminSermonsEmpty } from './AdminSermonsEmpty'
import { AdminSermonsHeader } from './AdminSermonsHeader'
import { AdminSermonsRetryFooter } from './AdminSermonsRetryFooter'
import { AdminSermonsTopActions } from './AdminSermonsTopActions'
import { styles } from './styles'

const CREATE_ROUTE = '/admin/sermons/create'
const LIST_TEST_ID = 'admin-sermons-list'

export const AdminSermonsScreen = () => {
  const isWide = useIsWideLayout()
  const { bottomBarHeight, topChromeScrollInset: scrollInset } = useScreenChromePadding()
  const router = useRouter()
  const { currentTheme } = useTheme()
  const { primary } = currentTheme
  const {
    isError,
    isLoading,
    isLoadingMore,
    isRefreshing,
    loadMore,
    loadMoreFailed,
    onOrderChange,
    onSearchChange,
    onSortChange,
    order,
    refresh,
    search,
    sermons,
    sort,
  } = useAdminSermons()
  const listData = isLoading ? [] : sermons
  const { containerProps, getRowFocus, handleScrollToIndexFailed, listRef } =
    useAdminSermonsListFocus(listData.length)
  const { listProps, scrollFieldIntoView } = useKeyboardFieldScroll(listRef)

  const openSermon = (sermon: APITypes.SermonEntity) => {
    router.push({ params: { id: sermon.id }, pathname: '/admin/sermons/[id]' })
  }

  // Бэкенд задаёт направление по умолчанию для каждой сортировки: `date` —
  // по убыванию (порядок загрузки), остальные — по возрастанию. Смена
  // сортировки подтягивает направление к этому умолчанию.
  const handleSortChange = (nextSort: APITypes.SermonControllerFindAllSort) => {
    onSortChange(nextSort)
    onOrderChange(nextSort === 'date' ? 'desc' : 'asc')
  }

  return (
    <InsetSyncView edges={INSET_SYNC_TOP_LEFT_RIGHT_EDGES}>
      <BlurBackdrop routeKey={BLUR_TARGET_ROUTES.adminSermons}>
        <View style={[styles.container, { backgroundColor: currentTheme.background }]}>
          <PullToRefresh onRefresh={refresh} refreshing={isRefreshing}>
            <View {...containerProps} style={styles.listWrapper}>
              <FormFieldScrollProvider value={scrollFieldIntoView}>
                <FlatList
                  ref={listRef}
                  {...listProps}
                  data={listData}
                  testID={LIST_TEST_ID}
                  onEndReachedThreshold={0.5}
                  keyboardDismissMode='on-drag'
                  keyExtractor={item => item.id}
                  keyboardShouldPersistTaps='handled'
                  onEndReached={() => void loadMore()}
                  onScrollToIndexFailed={handleScrollToIndexFailed}
                  refreshControl={createRefreshControl(isRefreshing, refresh, primary, scrollInset)}
                  ListEmptyComponent={<AdminSermonsEmpty isError={isError} isLoading={isLoading} />}
                  contentContainerStyle={[
                    styles.listContent,
                    { paddingBottom: bottomBarHeight + INDENTS.low, paddingTop: scrollInset },
                  ]}
                  renderItem={({ index, item }) => (
                    <AdminSermonRow
                      item={item}
                      listFocus={getRowFocus(index)}
                      onPress={() => openSermon(item)}
                    />
                  )}
                  ListFooterComponent={
                    <AdminSermonsRetryFooter
                      isLoadingMore={isLoadingMore}
                      loadMoreFailed={loadMoreFailed}
                      onRetry={() => void loadMore()}
                    />
                  }
                  ListHeaderComponent={
                    <AdminSermonsHeader
                      sort={sort}
                      order={order}
                      search={search}
                      showActions={!isWide}
                      count={sermons.length}
                      onOrderChange={onOrderChange}
                      onSortChange={handleSortChange}
                      onSearchChange={onSearchChange}
                      onCreate={() => router.push(CREATE_ROUTE)}
                    />
                  }
                />
              </FormFieldScrollProvider>
            </View>
            <WideTopActions>
              <AdminSermonsTopActions onCreate={() => router.push(CREATE_ROUTE)} />
            </WideTopActions>
          </PullToRefresh>
        </View>
      </BlurBackdrop>
    </InsetSyncView>
  )
}
