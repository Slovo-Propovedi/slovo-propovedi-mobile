import { Text, View } from 'react-native'
import { type APITypes } from 'shared/api'
import { useTheme } from 'shared/ui/theme'
import { CoversOrderToggle } from './CoversOrderToggle'
import { CoversSearchField } from './CoversSearchField'
import { CoversSortField } from './CoversSortField'
import { styles } from './styles'

const TITLE = 'Обложки'
const SUBTITLE = 'Обложки используются в проповедях и плейлистах; замена картинки сохраняет ID.'

// Шапка сетки обложек: заголовок, поиск, сортировка, порядок и прогресс загрузки.
export const CoversHeader = ({
  isLoading,
  isUploading,
  onChangeOrder,
  onChangeSearch,
  onChangeSort,
  order,
  progress,
  search,
  sortBy,
}: {
  isLoading: boolean
  isUploading: boolean
  onChangeOrder: () => void
  onChangeSearch: (search: string) => void
  onChangeSort: (sortBy: APITypes.CoversControllerFindAllSortBy) => void
  order: APITypes.CoversControllerFindAllOrder
  progress: number
  search: string
  sortBy: APITypes.CoversControllerFindAllSortBy
}) => {
  const { currentTheme } = useTheme()

  return (
    <View style={styles.header}>
      <Text style={[styles.title, { color: currentTheme.text }]}>{TITLE}</Text>
      <Text style={[styles.subtitle, { color: currentTheme.textMuted }]}>{SUBTITLE}</Text>
      <CoversSearchField value={search} isLoading={isLoading} onChangeText={onChangeSearch} />
      <View style={styles.controls}>
        <CoversSortField value={sortBy} onChange={onChangeSort} />
        <CoversOrderToggle order={order} onToggle={onChangeOrder} />
      </View>
      {isUploading ? (
        <View style={[styles.progressTrack, { backgroundColor: currentTheme.surface }]}>
          <View style={[styles.progressFill, { width: `${progress}%` }]} />
        </View>
      ) : null}
    </View>
  )
}
