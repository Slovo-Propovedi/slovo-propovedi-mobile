import Ionicons from '@expo/vector-icons/Ionicons'
import { useState } from 'react'
import { ActivityIndicator, Text, View } from 'react-native'
import { type APITypes } from 'shared/api'
import { CoverImage } from 'shared/ui'
import { EditableUrlField } from 'shared/ui/form'
import { IconButton } from 'shared/ui/icon-button'
import { COLORS, useTheme } from 'shared/ui/theme'
import { type CoverChange, useCoverAttach } from '../lib/useCoverAttach'
import { useFileUpload } from '../lib/useFileUpload'
import { CoverPickerModal } from './CoverPickerModal'
import { styles } from './styles'

const PICK_LABEL = 'Выбрать обложку'
const UPLOAD_LABEL = 'Загрузить изображение'
const REMOVE_LABEL = 'Убрать обложку'
const KIND = 'image'

// Выбор обложки: ручной URL, поиск существующих обложек (label/fileName),
// загрузка нового изображения и удаление привязанной обложки. Выбор из поиска
// только подставляет `coverId` и `artwork` без запросов; загрузка создаёт/находит
// обложку автоматически (`POST /covers`, идемпотентно по fileName).
export const CoverPicker = ({
  cover,
  coverId,
  onChange,
  value,
}: {
  cover: APITypes.CoverDto | null
  coverId: null | string
  onChange: (change: CoverChange) => void
  value: string
}) => {
  const { currentTheme } = useTheme()
  const [isOpen, setIsOpen] = useState(false)
  const { attachCover, error: coverError, isResolving } = useCoverAttach(onChange)
  const {
    error: uploadError,
    isUploading,
    pickAndUpload,
    progress,
  } = useFileUpload(KIND, uploaded => void attachCover(uploaded.fileName, uploaded.fileUrl))
  const error = coverError ?? uploadError

  return (
    <View>
      {value ? (
        <CoverImage
          eager
          uri={value}
          blurhash={cover?.blurhash}
          style={styles.coverPreview}
          imageWidth={cover?.imageWidth}
          imageHeight={cover?.imageHeight}
          imageStyle={styles.coverPreview}
        >
          {coverId !== null ? (
            <IconButton
              style={styles.removeOverlay}
              accessibilityLabel={REMOVE_LABEL}
              Icon={<Ionicons size={20} name='trash-outline' color={COLORS.white} />}
              onPress={() => onChange({ artwork: value, cover: null, coverId: null })}
            />
          ) : null}
        </CoverImage>
      ) : null}
      <EditableUrlField
        value={value}
        label='Обложка (URL)'
        placeholder='https://…'
        onChangeText={artwork => onChange({ artwork, cover: null, coverId: null })}
        actions={
          <View style={styles.fieldActions}>
            <IconButton
              disabled={isResolving}
              onPress={() => setIsOpen(true)}
              accessibilityLabel={PICK_LABEL}
              accessibilityState={{ disabled: isResolving }}
              Icon={<Ionicons size={20} name='image-outline' color={currentTheme.primary} />}
            />
            <IconButton
              disabled={isUploading}
              accessibilityLabel={UPLOAD_LABEL}
              onPress={() => void pickAndUpload()}
              accessibilityState={{ disabled: isUploading }}
              Icon={
                isUploading ? (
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
      {isOpen ? (
        <CoverPickerModal
          onClose={() => setIsOpen(false)}
          onSelect={selectedCover => {
            onChange({
              artwork: selectedCover.fileUrl,
              cover: selectedCover,
              coverId: selectedCover.id,
            })
            setIsOpen(false)
          }}
        />
      ) : null}
    </View>
  )
}
