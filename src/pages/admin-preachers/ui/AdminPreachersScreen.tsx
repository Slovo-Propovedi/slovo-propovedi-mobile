import { Stack, useRouter } from 'expo-router'
import { useCallback, useRef, useState } from 'react'
import { FlatList, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useAdminListHeaderActions } from 'widgets/admin-list-header'
import { type PreacherItem, usePreachers } from 'entities/preacher'
import { useSilentRefetchOnFocus } from 'shared/lib/hooks/useSilentRefetchOnFocus'
import { createRefreshControl, PullToRefresh } from 'shared/ui'
import { FormFieldScrollProvider, useKeyboardFieldScroll } from 'shared/ui/form'
import { INSET_SYNC_LATERAL_EDGES, InsetSyncView } from 'shared/ui/inset-sync'
import { INDENTS, useTheme } from 'shared/ui/theme'
import { PreacherRow } from './PreacherRow'
import { PreachersEmpty } from './PreachersEmpty'
import { PreacherSkeletonList } from './PreacherSkeletonList'
import { PreachersListFooter } from './PreachersListFooter'
import { PreachersSearchField } from './PreachersSearchField'
import { styles } from './styles'

const TITLE = 'Проповедники'
const SUBTITLE = 'ФИО и аватарка проповедника; аватарка — обложка из раздела «Обложки».'
const CREATE_LABEL = 'Создать проповедника'
const CREATE_ID = 'new'

export const AdminPreachersScreen = () => {
  const router = useRouter()
  const { bottom } = useSafeAreaInsets()
  const { currentTheme } = useTheme()
  const [search, setSearch] = useState('')
  const { isError, isLoading, isLoadingMore, isRefreshing, loadMore, preachers, refresh } =
    usePreachers(search)
  const listRef = useRef<FlatList<PreacherItem>>(null)
  const { listProps, scrollFieldIntoView } = useKeyboardFieldScroll(listRef)
  useSilentRefetchOnFocus(useCallback(async () => refresh(), [refresh]))

  const openEditor = useCallback(
    (id: string) => {
      router.push({ params: { id }, pathname: '/admin/preachers/[id]/edit' })
    },
    [router],
  )
  const openPreacher = useCallback(
    (preacher: PreacherItem) => openEditor(preacher.id),
    [openEditor],
  )
  const createPreacher = useCallback(() => openEditor(CREATE_ID), [openEditor])
  const headerOptions = useAdminListHeaderActions({
    icon: 'add-outline',
    isRefreshing,
    label: CREATE_LABEL,
    onAction: createPreacher,
    onRefresh: refresh,
  })

  return (
    <InsetSyncView edges={INSET_SYNC_LATERAL_EDGES}>
      <View style={[styles.container, { backgroundColor: currentTheme.background }]}>
        <Stack.Screen options={headerOptions} />
        <PullToRefresh onRefresh={refresh} refreshing={isRefreshing}>
          <FormFieldScrollProvider value={scrollFieldIntoView}>
            <FlatList
              ref={listRef}
              {...listProps}
              data={preachers}
              onEndReachedThreshold={0.5}
              testID='admin-preachers-list'
              keyboardDismissMode='on-drag'
              keyExtractor={item => item.id}
              onEndReached={() => loadMore()}
              keyboardShouldPersistTaps='handled'
              ListFooterComponent={<PreachersListFooter isLoadingMore={isLoadingMore} />}
              refreshControl={createRefreshControl(isRefreshing, refresh, currentTheme.primary)}
              contentContainerStyle={[styles.listContent, { paddingBottom: bottom + INDENTS.low }]}
              renderItem={({ item }) => (
                <PreacherRow preacher={item} onPress={() => openPreacher(item)} />
              )}
              ListEmptyComponent={
                isLoading ? (
                  <PreacherSkeletonList />
                ) : (
                  <PreachersEmpty isError={isError} isSearchActive={search.trim() !== ''} />
                )
              }
              ListHeaderComponent={
                <View style={styles.header}>
                  <Text style={[styles.title, { color: currentTheme.text }]}>{TITLE}</Text>
                  <Text style={[styles.subtitle, { color: currentTheme.textMuted }]}>
                    {SUBTITLE}
                  </Text>
                  <PreachersSearchField
                    value={search}
                    isLoading={isLoading}
                    onChangeText={setSearch}
                  />
                </View>
              }
            />
          </FormFieldScrollProvider>
        </PullToRefresh>
      </View>
    </InsetSyncView>
  )
}
