import { Stack, useRouter } from 'expo-router'
import { FlatList, Text, TextInput, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useAdminListHeaderActions } from 'widgets/admin-list-header'
import { useRequireAdminRole } from 'entities/auth'
import { createRefreshControl, EmptyState, PullToRefresh } from 'shared/ui'
import { INSET_SYNC_LATERAL_EDGES, InsetSyncView } from 'shared/ui/inset-sync'
import { INDENTS, useTheme } from 'shared/ui/theme'
import { TouchableItem } from 'shared/ui/touchable-item'
import { useAdminUsers } from '../lib/useAdminUsers'
import { AdminUserRow } from './AdminUserRow'
import { AdminUsersHeader } from './AdminUsersHeader'
import { styles } from './styles'

const CREATE_ROUTE = '/admin/users/create'
const EMPTY_MESSAGE = 'Пользователей пока нет'
const NOT_FOUND_MESSAGE = 'Ничего не найдено'
const LOAD_ERROR = 'Не удалось загрузить пользователей'
const LOAD_MORE_FAILED_LABEL = 'Повторить загрузку'
const SKELETON_ROWS = 6

const UserSkeletonList = () => (
  <>
    {Array.from({ length: SKELETON_ROWS }, (_, index) => (
      <AdminUserRow.Skeleton key={index} />
    ))}
  </>
)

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
          <FlatList
            onEndReachedThreshold={0.5}
            data={isLoading ? [] : users}
            keyboardDismissMode='on-drag'
            keyExtractor={item => item.id}
            keyboardShouldPersistTaps='handled'
            onEndReached={() => void loadMore()}
            refreshControl={createRefreshControl(isRefreshing, refresh, currentTheme.primary)}
            renderItem={({ item }) => (
              <AdminUserRow item={item} onPress={() => openUser(item.id)} />
            )}
            contentContainerStyle={[
              styles.listContent,
              { paddingBottom: insets.bottom + INDENTS.low },
            ]}
            ListEmptyComponent={
              isLoading ? (
                <UserSkeletonList />
              ) : isError ? (
                <Text style={[styles.error, { color: currentTheme.textMuted }]}>{LOAD_ERROR}</Text>
              ) : (
                <EmptyState message={emptyMessage} />
              )
            }
            ListFooterComponent={
              isLoadingMore ? (
                <AdminUserRow.Skeleton />
              ) : loadMoreFailed ? (
                <TouchableItem
                  onPress={() => void loadMore()}
                  style={[styles.retry, { backgroundColor: currentTheme.surface }]}
                >
                  <Text style={[styles.retryText, { color: currentTheme.primary }]}>
                    {LOAD_MORE_FAILED_LABEL}
                  </Text>
                </TouchableItem>
              ) : undefined
            }
            ListHeaderComponent={
              <View style={styles.header}>
                <AdminUsersHeader />
                <TextInput
                  value={search}
                  onChangeText={onSearchChange}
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
        </PullToRefresh>
      </View>
    </InsetSyncView>
  )
}
