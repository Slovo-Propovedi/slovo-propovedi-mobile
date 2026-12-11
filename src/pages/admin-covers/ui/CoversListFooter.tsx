import { ActivityIndicator, View } from 'react-native'
import { useTheme } from 'shared/ui/theme'
import { styles } from './styles'

// Подвал сетки обложек: индикатор подгрузки следующей страницы.
export const CoversListFooter = ({ isLoadingMore }: { isLoadingMore: boolean }) => {
  const { currentTheme } = useTheme()

  if (!isLoadingMore) return null

  return (
    <View style={styles.footer}>
      <ActivityIndicator color={currentTheme.primary} />
    </View>
  )
}
