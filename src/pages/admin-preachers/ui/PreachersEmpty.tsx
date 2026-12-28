import { Text } from 'react-native'
import { EmptyState } from 'shared/ui'
import { useTheme } from 'shared/ui/theme'
import { styles } from './styles'

const EMPTY_MESSAGE = 'Проповедников пока нет'
const NO_RESULTS_MESSAGE = 'Ничего не найдено'
const LOAD_ERROR_MESSAGE = 'Не удалось загрузить проповедников'

/**
 * Preachers list zero state: the load error, the empty catalog or an empty
 * search result.
 * @param props - List state flags.
 * @param props.isError - Whether the first page failed to load.
 * @param props.isSearchActive - Whether a search term filters the catalog.
 */
export const PreachersEmpty = ({
  isError,
  isSearchActive,
}: {
  isError: boolean
  isSearchActive: boolean
}) => {
  const { currentTheme } = useTheme()

  if (isError)
    return (
      <Text style={[styles.subtitle, { color: currentTheme.textMuted }]}>{LOAD_ERROR_MESSAGE}</Text>
    )

  return <EmptyState message={isSearchActive ? NO_RESULTS_MESSAGE : EMPTY_MESSAGE} />
}
