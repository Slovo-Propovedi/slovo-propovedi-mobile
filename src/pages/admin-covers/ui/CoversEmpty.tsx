import { ActivityIndicator, Text, View } from 'react-native'
import { EmptyState } from 'shared/ui'
import { useTheme } from 'shared/ui/theme'
import { styles } from './styles'

const EMPTY_MESSAGE = 'Обложек пока нет'
const LOAD_ERROR_MESSAGE = 'Не удалось загрузить обложки'

export const CoversEmpty = ({ isError, isLoading }: { isError: boolean; isLoading: boolean }) => {
  const { currentTheme } = useTheme()

  if (isLoading)
    return (
      <View style={styles.empty}>
        <ActivityIndicator color={currentTheme.primary} />
      </View>
    )

  if (isError)
    return (
      <Text style={[styles.subtitle, { color: currentTheme.textMuted }]}>{LOAD_ERROR_MESSAGE}</Text>
    )

  return <EmptyState message={EMPTY_MESSAGE} />
}
