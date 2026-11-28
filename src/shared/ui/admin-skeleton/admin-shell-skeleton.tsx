import { View } from 'react-native'
import { INSET_SYNC_TOP_LEFT_RIGHT_EDGES } from '../inset-sync/edges'
import { InsetSyncView } from '../inset-sync/InsetSyncView'
import { useOrientationInsets } from '../layout/lib/useOrientationInsets'
import { useTheme } from '../theme/ThemeContext/useTheme'
import { INDENTS } from '../theme/themed'
import { AdminSermonRowSkeleton } from './admin-list-skeleton'
import { SkeletonBar } from './admin-skeleton-row'
import { styles } from './styles'

const ROW_COUNT = 6

// Плейсхолдер оболочки админки: заголовок и строки списка проповедей вместо
// полноэкранного спиннера, пока восстанавливается сессия. Появляется сразу
// после сплэша, чтобы интерфейс не «прыгал» на первый экран админки.
export const AdminShellSkeleton = () => {
  const { currentTheme } = useTheme()
  const insets = useOrientationInsets()

  return (
    <InsetSyncView edges={INSET_SYNC_TOP_LEFT_RIGHT_EDGES}>
      <View
        style={[
          styles.shell,
          {
            backgroundColor: currentTheme.background,
            paddingLeft: insets.left,
            paddingRight: insets.right,
            paddingTop: INDENTS.medium + insets.top,
          },
        ]}
      >
        <SkeletonBar style={styles.shellTitle} />
        {Array.from({ length: ROW_COUNT }, (_, index) => (
          <AdminSermonRowSkeleton key={index} />
        ))}
      </View>
    </InsetSyncView>
  )
}
