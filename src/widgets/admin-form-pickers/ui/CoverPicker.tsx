import Ionicons from '@expo/vector-icons/Ionicons'
import { useState } from 'react'
import { ActivityIndicator, Text, View } from 'react-native'
import { CoverImage } from 'shared/ui'
import { EditableUrlField } from 'shared/ui/form'
import { IconButton } from 'shared/ui/icon-button'
import { useTheme } from 'shared/ui/theme'
import { TouchableItem } from 'shared/ui/touchable-item'
import { getFileKindLibraryIcon } from '../lib/fileKinds'
import { useAdminFiles } from '../lib/useAdminFiles'
import { type CoverChange, useCoverAttach } from '../lib/useCoverAttach'
import { useFileUpload } from '../lib/useFileUpload'
import { FileLibraryModal } from './FileLibraryModal'
import { styles } from './styles'

const PICK_LABEL = 'Выбрать из библиотеки'
const UPLOAD_LABEL = 'Загрузить изображение'
const REMOVE_LABEL = 'Удалить обложку'
const LIBRARY_TITLE = 'Библиотека изображений'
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
  const { files, isError, isLoading } = useAdminFiles(KIND)
  const { attachCover, error: coverError, isResolving } = useCoverAttach(onChange)

  const selectCover = (fileName: string, fileUrl: string) =>
    void attachCover(fileName, fileUrl).then(isAttached => isAttached && setIsOpen(false))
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
          <View style={styles.fieldActions}>
            {coverId !== null ? (
              <IconButton
                accessibilityLabel={REMOVE_LABEL}
                onPress={() => onChange({ artwork: value, coverId: null })}
                Icon={<Ionicons size={20} name='trash-outline' color={currentTheme.primary} />}
              />
            ) : null}
            <IconButton
              disabled={isBusy}
              accessibilityLabel={PICK_LABEL}
              onPress={() => setIsOpen(true)}
              accessibilityState={{ disabled: isBusy }}
              Icon={
                <Ionicons
                  size={20}
                  color={currentTheme.primary}
                  name={getFileKindLibraryIcon(KIND)}
                />
              }
            />
            <IconButton
              disabled={isBusy}
              accessibilityLabel={UPLOAD_LABEL}
              onPress={() => void pickAndUpload()}
              accessibilityState={{ disabled: isBusy }}
              Icon={
                isBusy ? (
                  <ActivityIndicator color={currentTheme.primary} />
                ) : (
                  <Ionicons size={20} name='cloud-upload-outline' color={currentTheme.primary} />
                )
              }
            />
          </View>
        }
      />
      {isUploading ? (
        <View style={[styles.progressTrack, { backgroundColor: currentTheme.surface }]}>
          <View style={[styles.progressFill, { width: `${progress}%` }]} />
        </View>
      ) : null}
      {error ? <Text style={[styles.hint, { color: currentTheme.primary }]}>{error}</Text> : null}
      <FileLibraryModal
        files={files}
        numColumns={3}
        visible={isOpen}
        isError={isError}
        isLoading={isLoading}
        title={LIBRARY_TITLE}
        onClose={() => setIsOpen(false)}
        renderFile={file => (
          <TouchableItem
            style={styles.gridCell}
            accessibilityLabel={file.fileName}
            onPress={() => void selectCover(file.fileName, file.fileUrl)}
          >
            <CoverImage uri={file.fileUrl} style={styles.gridImage} imageStyle={styles.gridImage} />
          </TouchableItem>
        )}
      />
    </View>
  )
}
