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
import { INSET_SYNC_TOP_LEFT_RIGHT_EDGES, InsetSyncView } from 'shared/ui/inset-sync'
import { useIsWideLayout, useOrientationInsets, useScreenChromePadding } from 'shared/ui/layout'
import { INDENTS, useTheme } from 'shared/ui/theme'
import { type AdminPlaylistsListItem } from '../lib/playlistListItem'
import { useAdminPlaylists } from '../lib/useAdminPlaylists'
import { AdminPlaylistRow } from './AdminPlaylistRow'
import { AdminPlaylistsHeader } from './AdminPlaylistsHeader'
import { AdminPlaylistsRetryFooter } from './AdminPlaylistsRetryFooter'
import { AdminPlaylistsTopActions } from './AdminPlaylistsTopActions'
import { styles } from './styles'

const CREATE_ROUTE = '/admin/playlists/create'
const SKELETON_ROWS = 6

const PlaylistSkeletonList = () => (
  <>
    {Array.from({ length: SKELETON_ROWS }, (_, index) => (
      <AdminPlaylistRow.Skeleton key={index} />
    ))}
  </>
)

export const AdminPlaylistsScreen = () => {
  const isWide = useIsWideLayout()
  const insets = useOrientationInsets()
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

  const openPlaylist = (playlist: AdminPlaylistsListItem) => {
    router.push({ params: { id: playlist.id }, pathname: '/admin/playlists/[id]' })
  }

  return (
    <InsetSyncView edges={INSET_SYNC_TOP_LEFT_RIGHT_EDGES}>
      <BlurBackdrop routeKey={BLUR_TARGET_ROUTES.adminPlaylists}>
        <View
          style={[
            styles.container,
            {
              backgroundColor: currentTheme.background,
              paddingLeft: insets.left,
              paddingRight: insets.right,
              paddingTop: insets.top,
            },
          ]}
        >
          <PullToRefresh onRefresh={refresh} refreshing={isRefreshing}>
            <FlatList
              onEndReachedThreshold={0.5}
              keyExtractor={item => item.id}
              data={isLoading ? [] : playlists}
              onEndReached={() => void loadMore()}
              refreshControl={createRefreshControl(isRefreshing, refresh, primary, scrollInset)}
              renderItem={({ item }) => (
                <AdminPlaylistRow item={item} onPress={() => openPlaylist(item)} />
              )}
              contentContainerStyle={[
                styles.listContent,
                { paddingBottom: bottomBarHeight + INDENTS.low, paddingTop: scrollInset },
              ]}
              ListFooterComponent={
                <AdminPlaylistsRetryFooter
                  isLoadingMore={isLoadingMore}
                  loadMoreFailed={loadMoreFailed}
                  onRetry={() => void loadMore()}
                />
              }
              ListEmptyComponent={
                isLoading ? (
                  <PlaylistSkeletonList />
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
            <WideTopActions>
              <AdminPlaylistsTopActions onCreate={() => router.push(CREATE_ROUTE)} />
            </WideTopActions>
          </PullToRefresh>
        </View>
      </BlurBackdrop>
    </InsetSyncView>
  )
}
