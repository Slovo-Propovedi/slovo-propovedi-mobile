import { TextInput } from 'react-native'
import { type APITypes } from 'shared/api'
import { INPUT_LIMITS } from 'shared/lib/validation/inputLimits'
import { CoverImage } from 'shared/ui'
import { useTheme } from 'shared/ui/theme'
import { TouchableItem } from 'shared/ui/touchable-item'
import { useCoverSearch } from '../lib/useCoverSearch'
import { LibraryModal } from './LibraryModal'
import { styles } from './styles'

const TITLE = 'Существующие обложки'
const EMPTY = 'Обложек не найдено'
const SEARCH_LABEL = 'Поиск обложек по названию'
const SEARCH_PLACEHOLDER = 'Название или имя файла'

/**
 * Поиск и выбор уже существующей обложки: выбор отдаёт саму обложку, а вызывающий
 * код подставляет её `fileUrl` и `id` без создания новой записи.
 * @param props - Видимость, закрытие и обработчик выбора.
 * @param props.onClose - Закрывает модалку.
 * @param props.onSelect - Получает выбранную обложку.
 * @param props.visible - Открыта ли модалка.
 */
export const CoverSearchModal = ({
  onClose,
  onSelect,
  visible,
}: {
  onClose: () => void
  onSelect: (cover: APITypes.CoverDto) => void
  visible: boolean
}) => {
  const { currentTheme } = useTheme()
  const search = useCoverSearch()

  return (
    <LibraryModal
      title={TITLE}
      numColumns={3}
      visible={visible}
      onClose={onClose}
      emptyMessage={EMPTY}
      items={search.covers}
      isError={search.isError}
      isLoading={search.isLoading}
      keyExtractor={cover => cover.id}
      renderItem={cover => (
        <TouchableItem
          style={styles.gridCell}
          onPress={() => onSelect(cover)}
          accessibilityLabel={cover.label ?? cover.fileName}
        >
          <CoverImage uri={cover.fileUrl} style={styles.gridImage} imageStyle={styles.gridImage} />
        </TouchableItem>
      )}
      header={
        <TextInput
          value={search.query}
          onChangeText={search.setQuery}
          placeholder={SEARCH_PLACEHOLDER}
          accessibilityLabel={SEARCH_LABEL}
          maxLength={INPUT_LIMITS.cover.search}
          placeholderTextColor={currentTheme.placeholder}
          style={[
            styles.searchInput,
            { borderColor: currentTheme.textMuted, color: currentTheme.text },
          ]}
        />
      }
    />
  )
}
