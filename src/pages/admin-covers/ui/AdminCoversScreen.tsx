import { useAction } from '@reatom/npm-react'
import { Stack, useRouter } from 'expo-router'
import { useCallback } from 'react'
import { ActivityIndicator, FlatList, Text, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useAdminListHeaderActions } from 'widgets/admin-list-header'
import { rememberCoverHandoff } from 'entities/cover'
import { type APITypes } from 'shared/api'
import { createRefreshControl, PullToRefresh } from 'shared/ui'
import { INSET_SYNC_LATERAL_EDGES, InsetSyncView } from 'shared/ui/inset-sync'
import { useOrientationInsets } from 'shared/ui/layout'
import { INDENTS, useTheme } from 'shared/ui/theme'
import { measureCoverGrid } from '../lib/measureCoverGrid'
import { useCovers } from '../lib/useCovers'
import { useCreateCover } from '../lib/useCreateCover'
import { CoversEmpty } from './CoversEmpty'
import { CoversGridRowSeparator } from './CoversGridRowSeparator'
import { CoversOrderToggle } from './CoversOrderToggle'
import { CoversSearchField } from './CoversSearchField'
import { CoversSortField } from './CoversSortField'
import { CoverTile } from './CoverTile'
import { styles } from './styles'

const TITLE = 'Обложки'
const SUBTITLE = 'Обложки используются в проповедях и плейлистах; замена картинки сохраняет ID.'
const UPLOAD_LABEL = 'Загрузить обложку'

export const AdminCoversScreen = () => {
  const router = useRouter()
  const rememberHandoff = useAction(rememberCoverHandoff)
  const { left, right } = useOrientationInsets()
  const { bottom } = useSafeAreaInsets()
  const { width: windowWidth } = useWindowDimensions()
  const { currentTheme } = useTheme()
  const {
    covers,
    isError,
    isLoading,
    isLoadingMore,
    isRefreshing,
    loadMore,
    order,
    refresh,
    search,
    setSearch,
    setSortBy,
    sortBy,
    toggleOrder,
  } = useCovers()
  const openCover = useCallback(
    (cover: APITypes.CoverDto) => {
      void rememberHandoff(cover)
      router.push({ params: { id: cover.id }, pathname: '/admin/covers/[id]/edit' })
    },
    [rememberHandoff, router],
  )
  const handleCreated = useCallback(
    (cover: APITypes.CoverDto) => {
      void refresh()
      openCover(cover)
    },
    [openCover, refresh],
  )
  const { createCover, isUploading, progress } = useCreateCover(handleCreated)
  const { numColumns, tileSize } = measureCoverGrid(windowWidth - left - right)
  const headerOptions = useAdminListHeaderActions({
    icon: 'cloud-upload-outline',
    isActionDisabled: isUploading,
    isRefreshing,
    label: UPLOAD_LABEL,
    onAction: () => void createCover(),
    onRefresh: refresh,
  })

  return (
    <InsetSyncView edges={INSET_SYNC_LATERAL_EDGES}>
      <View style={[styles.container, { backgroundColor: currentTheme.background }]}>
        <Stack.Screen options={headerOptions} />
        <PullToRefresh onRefresh={refresh} refreshing={isRefreshing}>
          <FlatList
            data={covers}
            numColumns={numColumns}
            testID='admin-covers-list'
            onEndReachedThreshold={0.5}
            keyExtractor={item => item.id}
            key={`covers-grid-${numColumns}`}
            columnWrapperStyle={styles.gridRow}
            onEndReached={() => void loadMore()}
            ItemSeparatorComponent={CoversGridRowSeparator}
            refreshControl={createRefreshControl(isRefreshing, refresh, currentTheme.primary)}
            contentContainerStyle={[styles.listContent, { paddingBottom: bottom + INDENTS.low }]}
            renderItem={({ item }) => (
              <CoverTile cover={item} size={tileSize} onPress={() => openCover(item)} />
            )}
            ListEmptyComponent={
              <CoversEmpty
                isError={isError}
                isLoading={isLoading}
                isSearchActive={search.trim() !== ''}
              />
            }
            ListFooterComponent={
              isLoadingMore ? (
                <View style={styles.footer}>
                  <ActivityIndicator color={currentTheme.primary} />
                </View>
              ) : undefined
            }
            ListHeaderComponent={
              <View style={styles.header}>
                <Text style={[styles.title, { color: currentTheme.text }]}>{TITLE}</Text>
                <Text style={[styles.subtitle, { color: currentTheme.textMuted }]}>{SUBTITLE}</Text>
                <CoversSearchField value={search} isLoading={isLoading} onChangeText={setSearch} />
                <View style={styles.controls}>
                  <CoversSortField value={sortBy} onChange={setSortBy} />
                  <CoversOrderToggle order={order} onToggle={toggleOrder} />
                </View>
                {isUploading ? (
                  <View style={[styles.progressTrack, { backgroundColor: currentTheme.surface }]}>
                    <View style={[styles.progressFill, { width: `${progress}%` }]} />
                  </View>
                ) : null}
              </View>
            }
          />
        </PullToRefresh>
      </View>
    </InsetSyncView>
  )
}
