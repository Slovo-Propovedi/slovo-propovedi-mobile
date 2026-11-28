import { Text } from 'react-native'
import { EmptyState } from 'shared/ui'
import { useTheme } from 'shared/ui/theme'
import { AdminSermonSkeletonList } from './AdminSermonSkeletonList'
import { styles } from './styles'

const LOAD_ERROR_MESSAGE = 'Не удалось загрузить проповеди'
const EMPTY_MESSAGE = 'Проповедей пока нет'

/**
 * The sermon list's zero state: skeletons on the first load, the network error,
 * or the empty message. Extracted from the screen so its FlatList props stay
 * readable.
 * @param root0 - Render state of the list.
 * @param root0.isError - Whether the first page failed to load.
 * @param root0.isLoading - Whether the first page is still loading.
 */
export const AdminSermonsEmpty = ({
  isError,
  isLoading,
}: {
  isError: boolean
  isLoading: boolean
}) => {
  const { currentTheme } = useTheme()

  if (isLoading) return <AdminSermonSkeletonList />
  if (isError)
    return (
      <Text style={[styles.error, { color: currentTheme.textMuted }]}>{LOAD_ERROR_MESSAGE}</Text>
    )

  return <EmptyState message={EMPTY_MESSAGE} />
}
