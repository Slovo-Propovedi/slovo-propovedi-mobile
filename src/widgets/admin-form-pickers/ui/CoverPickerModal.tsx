import { Text, TextInput, View } from 'react-native'
import { type APITypes } from 'shared/api'
import { INPUT_LIMITS } from 'shared/lib/validation/inputLimits'
import { CoverImage } from 'shared/ui'
import { useTheme } from 'shared/ui/theme'
import { TouchableItem } from 'shared/ui/touchable-item'
import { useCoverSearch } from '../lib/useCoverSearch'
import { CoverGridRowSeparator } from './CoverGridRowSeparator'
import { LibraryModal } from './LibraryModal'
import { styles } from './styles'

const TITLE = 'Существующие обложки'
const EMPTY = 'Обложек не найдено'
const SEARCH_LABEL = 'Поиск обложек по названию'
const SEARCH_PLACEHOLDER = 'Название или имя файла'

/**
 * Поиск и выбор уже существующей обложки: сервер ищет по label и fileName.
 * Выбор отдаёт саму обложку, вызывающий код подставляет её `fileUrl` и `id`
 * без создания новой записи.
 * @param props - Закрытие и обработчик выбора.
 * @param props.onClose - Закрывает модалку.
 * @param props.onSelect - Получает выбранную обложку.
 */
export const CoverPickerModal = ({
  onClose,
  onSelect,
}: {
  onClose: () => void
  onSelect: (cover: APITypes.CoverDto) => void
}) => {
  const { currentTheme } = useTheme()
  const search = useCoverSearch()

  const renderItem = (cover: APITypes.CoverDto) => {
    const caption = cover.label ?? cover.fileName

    return (
      <TouchableItem
        style={styles.coverCell}
        accessibilityLabel={caption}
        onPress={() => onSelect(cover)}
      >
        <CoverImage
          uri={cover.fileUrl}
          style={styles.gridImage}
          blurhash={cover.blurhash}
          imageStyle={styles.gridImage}
          imageWidth={cover.imageWidth}
          imageHeight={cover.imageHeight}
        />
        <Text numberOfLines={2} style={[styles.coverCaption, { color: currentTheme.text }]}>
          {caption}
        </Text>
      </TouchableItem>
    )
  }

  return (
    <LibraryModal
      visible
      title={TITLE}
      numColumns={3}
      onClose={onClose}
      emptyMessage={EMPTY}
      items={search.covers}
      renderItem={renderItem}
      isError={search.isError}
      dismissOnBackdrop={false}
      isLoading={search.isLoading}
      keyExtractor={cover => cover.id}
      itemSeparator={CoverGridRowSeparator}
      header={
        <View style={styles.searchHeader}>
          <TextInput
            autoFocus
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
        </View>
      }
    />
  )
}
