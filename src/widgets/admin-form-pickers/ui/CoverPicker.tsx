import Ionicons from '@expo/vector-icons/Ionicons'
import { useState } from 'react'
import { View } from 'react-native'
import { CoverImage } from 'shared/ui'
import { EditableUrlField } from 'shared/ui/form'
import { IconButton } from 'shared/ui/icon-button'
import { COLORS, useTheme } from 'shared/ui/theme'
import { useAdminFiles } from '../lib/useAdminFiles'
import { type CoverChange, useCoverAttach } from '../lib/useCoverAttach'
import { useFileUpload } from '../lib/useFileUpload'
import { CoverPickerModal } from './CoverPickerModal'
import { styles } from './styles'

const PICK_LABEL = 'Выбрать обложку'
const REMOVE_LABEL = 'Убрать обложку'
const KIND = 'image'

// Выбор обложки: одна кнопка открывает модалку сразу в поиске существующих
// обложек (label/fileName), а библиотека изображений с загрузкой нового файла —
// вторая вкладка той же модалки. Для файла из библиотеки или загрузки обложка
// создаётся на сервере автоматически (`POST /covers`, идемпотентно по fileName);
// ручной URL остаётся только строкой artwork, корзина на превью снимает coverId.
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
  const { files, isError: isFilesError, isLoading: isFilesLoading } = useAdminFiles(KIND)
  const { attachCover, error: coverError, isResolving } = useCoverAttach(onChange)

  const attachAndClose = (fileName: string, fileUrl: string) =>
    void attachCover(fileName, fileUrl).then(isAttached => isAttached && setIsOpen(false))
  const {
    error: uploadError,
    isUploading,
    pickAndUpload,
    progress,
  } = useFileUpload(KIND, uploaded => attachAndClose(uploaded.fileName, uploaded.fileUrl))

  return (
    <View>
      {value ? (
        <CoverImage eager uri={value} style={styles.coverPreview} imageStyle={styles.coverPreview}>
          {coverId !== null ? (
            <IconButton
              style={styles.removeOverlay}
              accessibilityLabel={REMOVE_LABEL}
              onPress={() => onChange({ artwork: value, coverId: null })}
              Icon={<Ionicons size={20} name='trash-outline' color={COLORS.white} />}
            />
          ) : null}
        </CoverImage>
      ) : null}
      <EditableUrlField
        value={value}
        label='Обложка (URL)'
        placeholder='https://…'
        onChangeText={artwork => onChange({ artwork, coverId: null })}
        actions={
          <IconButton
            disabled={isResolving}
            onPress={() => setIsOpen(true)}
            accessibilityLabel={PICK_LABEL}
            accessibilityState={{ disabled: isResolving }}
            Icon={<Ionicons size={20} name='image-outline' color={currentTheme.primary} />}
          />
        }
      />
      {isOpen ? (
        <CoverPickerModal
          files={files}
          progress={progress}
          isUploading={isUploading}
          isFilesError={isFilesError}
          onSelectFile={attachAndClose}
          isFilesLoading={isFilesLoading}
          onClose={() => setIsOpen(false)}
          error={coverError ?? uploadError}
          onUpload={() => void pickAndUpload()}
          onSelectCover={cover => {
            onChange({ artwork: cover.fileUrl, coverId: cover.id })
            setIsOpen(false)
          }}
        />
      ) : null}
    </View>
  )
}
