import { useState } from 'react'
import { Text, View } from 'react-native'
import { type APITypes } from 'shared/api'
import { CoverImage } from 'shared/ui'
import { EditableUrlField } from 'shared/ui/form'
import { useTheme } from 'shared/ui/theme'
import { TouchableItem } from 'shared/ui/touchable-item'
import { useAdminFiles } from '../lib/useAdminFiles'
import { type CoverChange, useCoverAttach } from '../lib/useCoverAttach'
import { useFileUpload } from '../lib/useFileUpload'
import { CoverFieldActions } from './CoverFieldActions'
import { CoverSearchModal } from './CoverSearchModal'
import { LibraryModal } from './LibraryModal'
import { styles } from './styles'

const LIBRARY_TITLE = 'Библиотека изображений'
const LIBRARY_EMPTY = 'Файлов нет'
const KIND = 'image'

// Выбор обложки: ручной ввод URL, галерея изображений из библиотеки файлов и
// загрузка нового изображения (multipart с прогрессом). Для файла из библиотеки
// или загрузки обложка создаётся на сервере автоматически (`POST /covers`,
// идемпотентно по fileName) — ручной URL остаётся только строкой artwork.
export const CoverPicker = ({
  coverId,
  onChange,
  value,
}: {
  coverId: null | string
  onChange: (change: CoverChange) => void
  value: string
}) => {
  const { currentTheme } = useTheme()
  const [isOpen, setIsOpen] = useState(false)
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const { files, isError, isLoading } = useAdminFiles(KIND)
  const { attachCover, error: coverError, isResolving } = useCoverAttach(onChange)

  const selectCover = (fileName: string, fileUrl: string) =>
    void attachCover(fileName, fileUrl).then(isAttached => isAttached && setIsOpen(false))
  const selectExistingCover = (cover: APITypes.CoverDto) => {
    onChange({ artwork: cover.fileUrl, coverId: cover.id })
    setIsSearchOpen(false)
  }
  const {
    error: uploadError,
    isUploading,
    pickAndUpload,
    progress,
  } = useFileUpload(KIND, uploaded => void attachCover(uploaded.fileName, uploaded.fileUrl))
  const isBusy = isUploading || isResolving
  const error = coverError ?? uploadError

  return (
    <View>
      {value ? (
        <CoverImage
          eager
          uri={value}
          style={styles.coverPreview}
          imageStyle={styles.coverPreview}
        />
      ) : null}
      <EditableUrlField
        value={value}
        label='Обложка (URL)'
        placeholder='https://…'
        onChangeText={artwork => onChange({ artwork, coverId: null })}
        actions={
          <CoverFieldActions
            isBusy={isBusy}
            coverId={coverId}
            isUploading={isUploading}
            onOpenLibrary={() => setIsOpen(true)}
            onUpload={() => void pickAndUpload()}
            onOpenSearch={() => setIsSearchOpen(true)}
            onRemove={() => onChange({ artwork: value, coverId: null })}
          />
        }
      />
      {isUploading ? (
        <View style={[styles.progressTrack, { backgroundColor: currentTheme.surface }]}>
          <View style={[styles.progressFill, { width: `${progress}%` }]} />
        </View>
      ) : null}
      {error ? <Text style={[styles.hint, { color: currentTheme.primary }]}>{error}</Text> : null}
      <LibraryModal
        items={files}
        numColumns={3}
        visible={isOpen}
        isError={isError}
        isLoading={isLoading}
        title={LIBRARY_TITLE}
        emptyMessage={LIBRARY_EMPTY}
        onClose={() => setIsOpen(false)}
        keyExtractor={file => file.fileName}
        renderItem={file => (
          <TouchableItem
            style={styles.gridCell}
            accessibilityLabel={file.fileName}
            onPress={() => void selectCover(file.fileName, file.fileUrl)}
          >
            <CoverImage uri={file.fileUrl} style={styles.gridImage} imageStyle={styles.gridImage} />
          </TouchableItem>
        )}
      />
      {isSearchOpen ? (
        <CoverSearchModal
          visible
          onSelect={selectExistingCover}
          onClose={() => setIsSearchOpen(false)}
        />
      ) : null}
    </View>
  )
}
