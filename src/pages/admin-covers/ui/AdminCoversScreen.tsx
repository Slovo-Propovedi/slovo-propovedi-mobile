import { useAction } from '@reatom/npm-react'
import { Stack, useRouter } from 'expo-router'
import { useCallback, useRef } from 'react'
import { FlatList, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useAdminListHeaderActions } from 'widgets/admin-list-header'
import { rememberCoverHandoff } from 'entities/cover'
import { type APITypes } from 'shared/api'
import { createRefreshControl, PullToRefresh } from 'shared/ui'
import { FormFieldScrollProvider, useKeyboardFieldScroll } from 'shared/ui/form'
import { INSET_SYNC_LATERAL_EDGES, InsetSyncView } from 'shared/ui/inset-sync'
import { useOrientationInsets } from 'shared/ui/layout'
import { INDENTS, useTheme } from 'shared/ui/theme'
import { measureCoverGrid } from '../lib/measureCoverGrid'
import { useCovers } from '../lib/useCovers'
import { useCreateCover } from '../lib/useCreateCover'
import { CoversEmpty } from './CoversEmpty'
import { CoversGridRowSeparator } from './CoversGridRowSeparator'
import { CoversHeader } from './CoversHeader'
import { CoversListFooter } from './CoversListFooter'
import { CoverTile } from './CoverTile'
import { styles } from './styles'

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
  const listRef = useRef<FlatList<APITypes.CoverDto>>(null)
  const { listProps, scrollFieldIntoView } = useKeyboardFieldScroll(listRef)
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
          <FormFieldScrollProvider value={scrollFieldIntoView}>
            <FlatList
              ref={listRef}
              {...listProps}
              data={covers}
              numColumns={numColumns}
              testID='admin-covers-list'
              onEndReachedThreshold={0.5}
              keyboardDismissMode='on-drag'
              keyExtractor={item => item.id}
              key={`covers-grid-${numColumns}`}
              columnWrapperStyle={styles.gridRow}
              keyboardShouldPersistTaps='handled'
              onEndReached={() => void loadMore()}
              ItemSeparatorComponent={CoversGridRowSeparator}
              ListFooterComponent={<CoversListFooter isLoadingMore={isLoadingMore} />}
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
              ListHeaderComponent={
                <CoversHeader
                  order={order}
                  search={search}
                  sortBy={sortBy}
                  progress={progress}
                  isLoading={isLoading}
                  onChangeSort={setSortBy}
                  isUploading={isUploading}
                  onChangeSearch={setSearch}
                  onChangeOrder={toggleOrder}
                />
              }
            />
          </FormFieldScrollProvider>
        </PullToRefresh>
      </View>
    </InsetSyncView>
  )
}
