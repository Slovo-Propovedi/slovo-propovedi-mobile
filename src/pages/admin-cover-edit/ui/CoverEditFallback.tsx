import { View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { EmptyState } from 'shared/ui'
import { INSET_SYNC_LATERAL_EDGES, InsetSyncView } from 'shared/ui/inset-sync'
import { useTheme } from 'shared/ui/theme'
import { CoverEditSkeleton } from './CoverEditSkeleton'
import { styles } from './styles'

const NOT_FOUND_MESSAGE = 'Обложка не найдена'

// Loading/not-found shell of the cover edit page. Kept separate so the screen
// component stays inside the file line budget.
export const CoverEditFallback = ({ isNotFound }: { isNotFound: boolean }) => {
  const { currentTheme } = useTheme()

  return (
    <InsetSyncView edges={INSET_SYNC_LATERAL_EDGES}>
      <SafeAreaView
        edges={['bottom']}
        style={[styles.container, { backgroundColor: currentTheme.background }]}
      >
        {isNotFound ? (
          <View style={styles.centered}>
            <EmptyState message={NOT_FOUND_MESSAGE} />
          </View>
        ) : (
          <CoverEditSkeleton />
        )}
      </SafeAreaView>
    </InsetSyncView>
  )
}
