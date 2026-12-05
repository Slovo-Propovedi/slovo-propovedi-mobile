import { ActivityIndicator, Text, View } from 'react-native'
import { EmptyState } from 'shared/ui'
import { useTheme } from 'shared/ui/theme'
import { styles } from './styles'

const EMPTY_MESSAGE = 'Обложек пока нет'
const NO_RESULTS_MESSAGE = 'Ничего не найдено'
const LOAD_ERROR_MESSAGE = 'Не удалось загрузить обложки'

/**
 * Covers list zero state: the first-load spinner, the load error, the empty
 * catalog or an empty search result.
 * @param props - List state flags.
 * @param props.isError - Whether the first page failed to load.
 * @param props.isLoading - Whether a page request is in flight.
 * @param props.isSearchActive - Whether a search term filters the catalog.
 */
export const CoversEmpty = ({
  isError,
  isLoading,
  isSearchActive,
}: {
  isError: boolean
  isLoading: boolean
  isSearchActive: boolean
}) => {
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

  return <EmptyState message={isSearchActive ? NO_RESULTS_MESSAGE : EMPTY_MESSAGE} />
}
