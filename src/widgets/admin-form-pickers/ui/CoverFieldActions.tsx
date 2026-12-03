import Ionicons from '@expo/vector-icons/Ionicons'
import { ActivityIndicator, View } from 'react-native'
import { IconButton } from 'shared/ui/icon-button'
import { useTheme } from 'shared/ui/theme'
import { getFileKindLibraryIcon } from '../lib/fileKinds'
import { styles } from './styles'

const PICK_LABEL = 'Выбрать из библиотеки'
const SEARCH_LABEL = 'Найти обложку'
const UPLOAD_LABEL = 'Загрузить изображение'
const REMOVE_LABEL = 'Удалить обложку'
const KIND = 'image'

/**
 * Action icons of the cover URL field: detach, search existing covers, open the
 * file library and upload a new image.
 * @param props - Attachment state and action handlers.
 * @param props.coverId - Attached cover id; the detach action shows when set.
 * @param props.isBusy - Disables the actions while an attach is in flight.
 * @param props.isUploading - Swaps the upload icon for a spinner.
 * @param props.onRemove - Detaches the cover while keeping the artwork URL.
 * @param props.onOpenLibrary - Opens the file library (new files).
 * @param props.onOpenSearch - Opens the existing-covers search.
 * @param props.onUpload - Starts the image picker and upload.
 */
export const CoverFieldActions = ({
  coverId,
  isBusy,
  isUploading,
  onOpenLibrary,
  onOpenSearch,
  onRemove,
  onUpload,
}: {
  coverId: null | string
  isBusy: boolean
  isUploading: boolean
  onOpenLibrary: () => void
  onOpenSearch: () => void
  onRemove: () => void
  onUpload: () => void
}) => {
  const { currentTheme } = useTheme()

  return (
    <View style={styles.fieldActions}>
      {coverId !== null ? (
        <IconButton
          onPress={onRemove}
          accessibilityLabel={REMOVE_LABEL}
          Icon={<Ionicons size={20} name='trash-outline' color={currentTheme.primary} />}
        />
      ) : null}
      <IconButton
        disabled={isBusy}
        onPress={onOpenSearch}
        accessibilityLabel={SEARCH_LABEL}
        accessibilityState={{ disabled: isBusy }}
        Icon={<Ionicons size={20} name='search' color={currentTheme.primary} />}
      />
      <IconButton
        disabled={isBusy}
        onPress={onOpenLibrary}
        accessibilityLabel={PICK_LABEL}
        accessibilityState={{ disabled: isBusy }}
        Icon={
          <Ionicons size={20} color={currentTheme.primary} name={getFileKindLibraryIcon(KIND)} />
        }
      />
      <IconButton
        disabled={isBusy}
        onPress={onUpload}
        accessibilityLabel={UPLOAD_LABEL}
        accessibilityState={{ disabled: isBusy }}
        Icon={
          isUploading ? (
            <ActivityIndicator color={currentTheme.primary} />
          ) : (
            <Ionicons size={20} name='cloud-upload-outline' color={currentTheme.primary} />
          )
        }
      />
    </View>
  )
}
