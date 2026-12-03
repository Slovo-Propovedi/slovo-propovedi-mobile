import { useState } from 'react'
import { Text } from 'react-native'
import { type APITypes } from 'shared/api'
import { CoverImage } from 'shared/ui'
import { useTheme } from 'shared/ui/theme'
import { TouchableItem } from 'shared/ui/touchable-item'
import { useCoverSearch } from '../lib/useCoverSearch'
import { CoverGridRowSeparator } from './CoverGridRowSeparator'
import { type CoverModalMode, CoverPickerModalHeader } from './CoverPickerModalHeader'
import { LibraryModal } from './LibraryModal'
import { styles } from './styles'

const SEARCH_TITLE = 'Существующие обложки'
const LIBRARY_TITLE = 'Библиотека изображений'
const SEARCH_EMPTY = 'Обложек не найдено'
const LIBRARY_EMPTY = 'Файлов нет'

type CoverModalItem =
  | { caption: string; cover: APITypes.CoverDto; kind: 'cover' }
  | { caption: string; file: APITypes.FileMetadataDto; kind: 'file' }

const toItems = (
  mode: CoverModalMode,
  covers: APITypes.CoverDto[],
  files: APITypes.FileMetadataDto[],
): CoverModalItem[] =>
  mode === 'search'
    ? covers.map(cover => ({ caption: cover.label ?? cover.fileName, cover, kind: 'cover' }))
    : files.map(file => ({ caption: file.fileName, file, kind: 'file' }))

/**
 * Модалка обложки: открывается в режиме поиска существующих обложек (label/fileName)
 * и переключается на библиотеку изображений с загрузкой нового файла.
 * @param props - Данные каталога, состояние загрузки и обработчики выбора.
 * @param props.error - Ошибка привязки/загрузки, показывается в шапке.
 * @param props.files - Изображения библиотеки файлов.
 * @param props.isFilesError - Ошибка загрузки библиотеки.
 * @param props.isFilesLoading - Идёт загрузка библиотеки.
 * @param props.isUploading - Идёт загрузка нового изображения.
 * @param props.onClose - Закрывает модалку.
 * @param props.onSelectCover - Получает выбранную существующую обложку.
 * @param props.onSelectFile - Получает имя и URL файла из библиотеки.
 * @param props.onUpload - Запускает системный пикер и загрузку изображения.
 * @param props.progress - Прогресс загрузки нового изображения.
 */
export const CoverPickerModal = ({
  error,
  files,
  isFilesError,
  isFilesLoading,
  isUploading,
  onClose,
  onSelectCover,
  onSelectFile,
  onUpload,
  progress,
}: {
  error: null | string
  files: APITypes.FileMetadataDto[]
  isFilesError: boolean
  isFilesLoading: boolean
  isUploading: boolean
  onClose: () => void
  onSelectCover: (cover: APITypes.CoverDto) => void
  onSelectFile: (fileName: string, fileUrl: string) => void
  onUpload: () => void
  progress: number
}) => {
  const { currentTheme } = useTheme()
  const [mode, setMode] = useState<CoverModalMode>('search')
  const search = useCoverSearch()
  const isSearch = mode === 'search'

  const renderItem = (item: CoverModalItem) => (
    <TouchableItem
      style={styles.coverCell}
      accessibilityLabel={item.caption}
      onPress={() =>
        item.kind === 'cover'
          ? onSelectCover(item.cover)
          : onSelectFile(item.file.fileName, item.file.fileUrl)
      }
    >
      <CoverImage
        style={styles.gridImage}
        imageStyle={styles.gridImage}
        uri={item.kind === 'cover' ? item.cover.fileUrl : item.file.fileUrl}
      />
      <Text numberOfLines={2} style={[styles.coverCaption, { color: currentTheme.text }]}>
        {item.caption}
      </Text>
    </TouchableItem>
  )

  return (
    <LibraryModal
      visible
      numColumns={3}
      onClose={onClose}
      renderItem={renderItem}
      itemSeparator={CoverGridRowSeparator}
      items={toItems(mode, search.covers, files)}
      title={isSearch ? SEARCH_TITLE : LIBRARY_TITLE}
      isError={isSearch ? search.isError : isFilesError}
      emptyMessage={isSearch ? SEARCH_EMPTY : LIBRARY_EMPTY}
      isLoading={isSearch ? search.isLoading : isFilesLoading}
      keyExtractor={item => (item.kind === 'cover' ? item.cover.id : item.file.fileName)}
      header={
        <CoverPickerModalHeader
          mode={mode}
          error={error}
          isSearch={isSearch}
          progress={progress}
          onUpload={onUpload}
          query={search.query}
          onModeChange={setMode}
          isUploading={isUploading}
          setQuery={search.setQuery}
        />
      }
    />
  )
}
