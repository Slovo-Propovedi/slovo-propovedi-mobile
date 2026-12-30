import { Stack, useRouter } from 'expo-router'
import { FlatList, Text, TextInput, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useAdminListHeaderActions } from 'widgets/admin-list-header'
import { useRequireAdminRole } from 'entities/auth'
import { createRefreshControl, EmptyState, PullToRefresh } from 'shared/ui'
import { useKeyboardFieldScroll } from 'shared/ui/form'
import { INSET_SYNC_LATERAL_EDGES, InsetSyncView } from 'shared/ui/inset-sync'
import { INDENTS, useTheme } from 'shared/ui/theme'
import { useAdminUsers } from '../lib/useAdminUsers'
import { useAdminUsersListFocus } from '../lib/useAdminUsersListFocus'
import { AdminUserRow } from './AdminUserRow'
import { AdminUsersFooter } from './AdminUsersFooter'
import { AdminUsersHeader } from './AdminUsersHeader'
import { AdminUsersSkeletonList } from './AdminUsersSkeletonList'
import { styles } from './styles'

const CREATE_ROUTE = '/admin/users/create'
const EMPTY_MESSAGE = 'Пользователей пока нет'
const NOT_FOUND_MESSAGE = 'Ничего не найдено'
const LOAD_ERROR = 'Не удалось загрузить пользователей'

// Список пользователей админки (только для роли admin): поиск по загруженным
// страницам, автодозагрузка при достижении конца и переход к детали/созданию.
export const AdminUsersScreen = () => {
  useRequireAdminRole()
  const insets = useSafeAreaInsets()
  const router = useRouter()
  const { currentTheme } = useTheme()
  const {
    isError,
    isLoading,
    isLoadingMore,
    isRefreshing,
    loadMore,
    loadMoreFailed,
    onSearchChange,
    refresh,
    search,
    users,
  } = useAdminUsers()
  const listData = isLoading ? [] : users
  const { containerProps, getRowFocus, handleScrollToIndexFailed, listRef } =
    useAdminUsersListFocus(listData.length)
  const { listProps, scrollFieldIntoView } = useKeyboardFieldScroll(listRef)

  const openUser = (id: string) => {
    router.push({ params: { id }, pathname: '/admin/users/[id]' })
  }

  const headerOptions = useAdminListHeaderActions({
    icon: 'person-add-outline',
    isRefreshing,
    label: 'Создать пользователя',
    onAction: () => router.push(CREATE_ROUTE),
    onRefresh: refresh,
  })

  const emptyMessage = search.trim() !== '' ? NOT_FOUND_MESSAGE : EMPTY_MESSAGE

  return (
    <InsetSyncView edges={INSET_SYNC_LATERAL_EDGES}>
      <View style={[styles.container, { backgroundColor: currentTheme.background }]}>
        <Stack.Screen options={headerOptions} />
        <PullToRefresh onRefresh={refresh} refreshing={isRefreshing}>
          <View {...containerProps} style={styles.listWrapper}>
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
              refreshControl={createRefreshControl(isRefreshing, refresh, currentTheme.primary)}
              contentContainerStyle={[
                styles.listContent,
                { paddingBottom: insets.bottom + INDENTS.low },
              ]}
              renderItem={({ index, item }) => (
                <AdminUserRow
                  item={item}
                  listFocus={getRowFocus(index)}
                  onPress={() => openUser(item.id)}
                />
              )}
              ListFooterComponent={
                <AdminUsersFooter
                  isLoadingMore={isLoadingMore}
                  loadMoreFailed={loadMoreFailed}
                  onRetry={() => void loadMore()}
                />
              }
              ListEmptyComponent={
                isLoading ? (
                  <AdminUsersSkeletonList />
                ) : isError ? (
                  <Text style={[styles.error, { color: currentTheme.textMuted }]}>
                    {LOAD_ERROR}
                  </Text>
                ) : (
                  <EmptyState message={emptyMessage} />
                )
              }
              ListHeaderComponent={
                <View style={styles.header}>
                  <AdminUsersHeader />
                  <TextInput
                    value={search}
                    onChangeText={onSearchChange}
                    onFocus={scrollFieldIntoView}
                    placeholder='Имя, email или логин…'
                    accessibilityLabel='Поиск пользователей'
                    placeholderTextColor={currentTheme.placeholder}
                    style={[
                      styles.input,
                      { borderColor: currentTheme.textMuted, color: currentTheme.text },
                    ]}
                  />
                </View>
              }
            />
          </View>
        </PullToRefresh>
      </View>
    </InsetSyncView>
  )
}
