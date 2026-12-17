import { useAction } from '@reatom/npm-react'
import { type Href, Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { useMemo, useState } from 'react'
import { Text, View } from 'react-native'
import DraggableFlatList, { type RenderItemParams } from 'react-native-draggable-flatlist'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useAdminDetailHeader } from 'widgets/admin-form-header'
import { type APITypes } from 'shared/api'
import { showToast } from 'shared/model'
import { AdminContentSkeleton, EmptyState } from 'shared/ui'
import { ConfirmDialog } from 'shared/ui/confirm-dialog'
import { INSET_SYNC_LATERAL_EDGES, InsetSyncView } from 'shared/ui/inset-sync'
import { useTheme } from 'shared/ui/theme'
import { useAdminSectionDetail } from '../lib/useAdminSectionDetail'
import { useSectionDetailPlaylistsFocus } from '../lib/useSectionDetailPlaylistsFocus'
import { SectionDetailHeader } from './SectionDetailHeader'
import { SectionDetailPlaylistRow } from './SectionDetailPlaylistRow'
import { SectionDetailStats } from './SectionDetailStats'
import { styles } from './styles'

const DELETE_SUCCESS_MESSAGE = 'Раздел удалён'
const DELETE_TITLE = 'Удалить раздел?'

export const AdminSectionDetailScreen = () => {
  const router = useRouter()
  const { currentTheme } = useTheme()
  const params = useLocalSearchParams<{ id: string }>()
  const id = params.id ?? ''
  const { isDeleting, isNotFound, playlists, remove, reorder, section } = useAdminSectionDetail(id)
  const { containerProps, getRowFocus } = useSectionDetailPlaylistsFocus(playlists.length)
  const showToastAction = useAction(showToast)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)

  const handleDelete = async () => {
    setIsDeleteOpen(false)
    if (await remove()) {
      showToastAction(DELETE_SUCCESS_MESSAGE)
      router.back()
    }
  }

  // Memoized so expo-router's setOptions does not see a fresh object each render.
  const editRoute = useMemo<Href>(
    () => ({ params: { id }, pathname: '/admin/sections/[id]/edit' }),
    [id],
  )
  const headerOptions = useAdminDetailHeader({
    editRoute,
    onDelete: () => setIsDeleteOpen(true),
    title: section?.title ?? '',
  })

  const renderItem = ({ drag, isActive, item }: RenderItemParams<APITypes.SectionPlaylist>) => (
    <SectionDetailPlaylistRow
      item={item}
      drag={drag}
      isActive={isActive}
      listFocus={getRowFocus(playlists.findIndex(candidate => candidate.id === item.id))}
      onPress={() => router.push({ params: { id: item.id }, pathname: '/admin/playlists/[id]' })}
    />
  )

  if (!section)
    return (
      <InsetSyncView edges={INSET_SYNC_LATERAL_EDGES}>
        <SafeAreaView
          edges={['bottom']}
          style={[styles.container, { backgroundColor: currentTheme.background }]}
        >
          {isNotFound ? (
            <View style={styles.centered}>
              <EmptyState message='Раздел не найден' />
            </View>
          ) : (
            <View style={styles.listContent}>
              <AdminContentSkeleton />
            </View>
          )}
        </SafeAreaView>
      </InsetSyncView>
    )

  return (
    <InsetSyncView edges={INSET_SYNC_LATERAL_EDGES}>
      <SafeAreaView
        edges={['bottom']}
        style={[styles.container, { backgroundColor: currentTheme.background }]}
      >
        <Stack.Screen options={headerOptions} />
        <View {...containerProps} style={styles.listWrapper}>
          <DraggableFlatList
            data={playlists}
            renderItem={renderItem}
            keyExtractor={item => item.id}
            containerStyle={styles.listContainer}
            contentContainerStyle={styles.listContent}
            onDragEnd={({ data }) => void reorder(data)}
            ListEmptyComponent={<EmptyState message='Плейлистов пока нет' />}
            ListHeaderComponent={
              <View>
                <SectionDetailHeader title={section.title} description={section.description} />
                <SectionDetailStats section={section} />
                <Text style={[styles.playlistsTitle, { color: currentTheme.text }]}>
                  {`Плейлисты раздела (${playlists.length})`}
                </Text>
              </View>
            }
          />
        </View>
        <ConfirmDialog
          title={DELETE_TITLE}
          visible={isDeleteOpen}
          onConfirm={() => void handleDelete()}
          onCancel={() => setIsDeleteOpen(false)}
          confirmText={isDeleting ? 'Удаление…' : 'Удалить'}
          message={`Раздел «${section.title}» будет удалён безвозвратно.`}
        />
      </SafeAreaView>
    </InsetSyncView>
  )
}
