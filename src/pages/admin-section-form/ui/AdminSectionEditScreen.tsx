import { useLocalSearchParams } from 'expo-router'
import { View } from 'react-native'
import { AdminContentSkeleton, EmptyState } from 'shared/ui'
import { INSET_SYNC_LATERAL_EDGES, InsetSyncView } from 'shared/ui/inset-sync'
import { useTheme } from 'shared/ui/theme'
import { useAdminSectionEntity } from '../lib/useAdminSectionEntity'
import { SectionForm } from './SectionForm'
import { styles } from './styles'

// Экран редактирования раздела: грузит сущность и монтирует форму только после
// успешной загрузки, чтобы пропсы initial оставались стабильными.
export const AdminSectionEditScreen = () => {
  const { currentTheme } = useTheme()
  const params = useLocalSearchParams<{ id: string }>()
  const id = params.id ?? ''
  const { isLoading, isNotFound, section } = useAdminSectionEntity(id)

  if (section)
    return (
      <View style={[styles.container, { backgroundColor: currentTheme.background }]}>
        <SectionForm id={id} mode='edit' initial={section} />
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
            <EmptyState message='Раздел не найден' />
          </View>
        )}
      </View>
    </InsetSyncView>
  )
}
