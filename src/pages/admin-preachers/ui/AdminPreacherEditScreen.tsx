import { useLocalSearchParams } from 'expo-router'
import { View } from 'react-native'
import { AdminContentSkeleton, EmptyState } from 'shared/ui'
import { INSET_SYNC_LATERAL_EDGES, InsetSyncView } from 'shared/ui/inset-sync'
import { useTheme } from 'shared/ui/theme'
import { useAdminPreacherEntity } from '../lib/useAdminPreacherEntity'
import { PreacherForm } from './PreacherForm'
import { styles } from './styles'

const CREATE_ID = 'new'
const NOT_FOUND_MESSAGE = 'Проповедник не найден'

// Редактор проповедника: id === 'new' — создание, иначе загрузка сущности и
// форма редактирования (стабильные пропсы initial после успешной загрузки).
export const AdminPreacherEditScreen = () => {
  const { currentTheme } = useTheme()
  const params = useLocalSearchParams<{ id: string }>()
  const id = params.id ?? ''
  const isCreate = id === CREATE_ID
  const { isLoading, isNotFound, preacher } = useAdminPreacherEntity(isCreate ? '' : id)

  if (isCreate)
    return (
      <View style={[styles.container, { backgroundColor: currentTheme.background }]}>
        <PreacherForm mode='create' />
      </View>
    )

  if (preacher)
    return (
      <View style={[styles.container, { backgroundColor: currentTheme.background }]}>
        <PreacherForm id={id} mode='edit' initial={preacher} />
      </View>
    )

  return (
    <InsetSyncView edges={INSET_SYNC_LATERAL_EDGES}>
      <View style={[styles.container, { backgroundColor: currentTheme.background }]}>
        {isLoading && !isNotFound ? (
          <View style={styles.formContent}>
            <AdminContentSkeleton />
          </View>
        ) : (
          <View style={styles.centered}>
            <EmptyState message={NOT_FOUND_MESSAGE} />
          </View>
        )}
      </View>
    </InsetSyncView>
  )
}
