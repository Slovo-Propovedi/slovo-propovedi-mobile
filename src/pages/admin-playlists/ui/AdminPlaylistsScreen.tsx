import { useRouter } from 'expo-router'
import { FlatList, Text, View } from 'react-native'
import {
  BLUR_TARGET_ROUTES,
  BlurBackdrop,
  createRefreshControl,
  EmptyState,
  PullToRefresh,
  WideTopActions,
} from 'shared/ui'
import { FormFieldScrollProvider, useKeyboardFieldScroll } from 'shared/ui/form'
import { INSET_SYNC_TOP_LEFT_RIGHT_EDGES, InsetSyncView } from 'shared/ui/inset-sync'
import { useIsWideLayout, useScreenChromePadding } from 'shared/ui/layout'
import { INDENTS, useTheme } from 'shared/ui/theme'
import { type AdminPlaylistsListItem } from '../lib/playlistListItem'
import { useAdminPlaylists } from '../lib/useAdminPlaylists'
import { useAdminPlaylistsListFocus } from '../lib/useAdminPlaylistsListFocus'
import { AdminPlaylistRow } from './AdminPlaylistRow'
import { AdminPlaylistsHeader } from './AdminPlaylistsHeader'
import { AdminPlaylistSkeletonList } from './AdminPlaylistSkeletonList'
import { AdminPlaylistsRetryFooter } from './AdminPlaylistsRetryFooter'
import { AdminPlaylistsTopActions } from './AdminPlaylistsTopActions'
import { styles } from './styles'

const CREATE_ROUTE = '/admin/playlists/create'

export const AdminPlaylistsScreen = () => {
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
    playlists,
    refresh,
    search,
    sort,
  } = useAdminPlaylists()
  const listData = isLoading ? [] : playlists
  const { containerProps, getRowFocus, handleScrollToIndexFailed, listRef } =
    useAdminPlaylistsListFocus(listData.length)
  const { listProps, scrollFieldIntoView } = useKeyboardFieldScroll(listRef)

  const openPlaylist = (playlist: AdminPlaylistsListItem) => {
    router.push({ params: { id: playlist.id }, pathname: '/admin/playlists/[id]' })
  }

  return (
    <InsetSyncView edges={INSET_SYNC_TOP_LEFT_RIGHT_EDGES}>
      <BlurBackdrop routeKey={BLUR_TARGET_ROUTES.adminPlaylists}>
        <View style={[styles.container, { backgroundColor: currentTheme.background }]}>
          <PullToRefresh onRefresh={refresh} refreshing={isRefreshing}>
            <View {...containerProps} style={styles.listWrapper}>
              <FormFieldScrollProvider value={scrollFieldIntoView}>
                <FlatList
                  ref={listRef}
                  {...listProps}
                  data={listData}
                  onEndReachedThreshold={0.5}
                  keyboardDismissMode='on-drag'
                  keyExtractor={item => item.id}
                  keyboardShouldPersistTaps='handled'
                  onEndReached={() => void loadMore()}
                  onScrollToIndexFailed={handleScrollToIndexFailed}
                  refreshControl={createRefreshControl(isRefreshing, refresh, primary, scrollInset)}
                  contentContainerStyle={[
                    styles.listContent,
                    { paddingBottom: bottomBarHeight + INDENTS.low, paddingTop: scrollInset },
                  ]}
                  renderItem={({ index, item }) => (
                    <AdminPlaylistRow
                      item={item}
                      listFocus={getRowFocus(index)}
                      onPress={() => openPlaylist(item)}
                    />
                  )}
                  ListFooterComponent={
                    <AdminPlaylistsRetryFooter
                      isLoadingMore={isLoadingMore}
                      loadMoreFailed={loadMoreFailed}
                      onRetry={() => void loadMore()}
                    />
                  }
                  ListEmptyComponent={
                    isLoading ? (
                      <AdminPlaylistSkeletonList />
                    ) : isError ? (
                      <Text style={[styles.error, { color: currentTheme.textMuted }]}>
                        Не удалось загрузить плейлисты
                      </Text>
                    ) : (
                      <EmptyState message='Плейлистов пока нет' />
                    )
                  }
                  ListHeaderComponent={
                    <AdminPlaylistsHeader
                      sort={sort}
                      order={order}
                      search={search}
                      showActions={!isWide}
                      count={playlists.length}
                      onSortChange={onSortChange}
                      onOrderChange={onOrderChange}
                      onSearchChange={onSearchChange}
                      onCreate={() => router.push(CREATE_ROUTE)}
                    />
                  }
                />
              </FormFieldScrollProvider>
            </View>
            <WideTopActions>
              <AdminPlaylistsTopActions onCreate={() => router.push(CREATE_ROUTE)} />
            </WideTopActions>
          </PullToRefresh>
        </View>
      </BlurBackdrop>
    </InsetSyncView>
  )
}
