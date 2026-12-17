import { Text } from 'react-native'
import { useTheme } from 'shared/ui/theme'
import { TouchableItem } from 'shared/ui/touchable-item'
import { AdminUserRow } from './AdminUserRow'
import { styles } from './styles'

const LOAD_MORE_FAILED_LABEL = 'Повторить загрузку'

export const AdminUsersFooter = ({
  isLoadingMore,
  loadMoreFailed,
  onRetry,
}: {
  isLoadingMore: boolean
  loadMoreFailed: boolean
  onRetry: () => void
}) => {
  const { currentTheme } = useTheme()

  if (isLoadingMore) return <AdminUserRow.Skeleton />
  if (!loadMoreFailed) return null

  return (
    <TouchableItem
      onPress={onRetry}
      style={[styles.retry, { backgroundColor: currentTheme.surface }]}
    >
      <Text style={[styles.retryText, { color: currentTheme.primary }]}>
        {LOAD_MORE_FAILED_LABEL}
      </Text>
    </TouchableItem>
  )
}
