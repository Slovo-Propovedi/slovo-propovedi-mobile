import Ionicons from '@expo/vector-icons/Ionicons'
import { Image } from 'expo-image'
import { ActivityIndicator, Pressable, View } from 'react-native'
import { IconButton } from 'shared/ui'
import { COLORS, useTheme } from 'shared/ui/theme'
import { styles } from './styles'

const OPEN_LABEL = 'Открыть обложку'
const CHANGE_LABEL = 'Сменить изображение'

/**
 * Inline cover preview of the editor: tap the image to open the fullscreen
 * viewer, or use the round icon-only button overlaid on the preview's top-right
 * corner to replace the image. The button mirrors the cover picker's detach
 * overlay so both thumbnails use the same affordance.
 * @param props - Image source and preview actions.
 * @param props.isChanging - Upload in flight; locks both actions and spins.
 * @param props.onChangeImage - Starts the pick → upload → PATCH flow.
 * @param props.onImageSize - Reports the source size for the BlurHash preview.
 * @param props.onOpenViewer - Opens the fullscreen zoom viewer.
 * @param props.uri - Current cover file URL.
 */
export const CoverPreview = ({
  isChanging,
  onChangeImage,
  onImageSize,
  onOpenViewer,
  uri,
}: {
  isChanging: boolean
  onChangeImage: () => void
  onImageSize: (size: { height: number; width: number }) => void
  onOpenViewer: () => void
  uri: string
}) => {
  const { currentTheme } = useTheme()

  return (
    <View style={[styles.imageWrapper, { backgroundColor: currentTheme.surface }]}>
      <Pressable
        disabled={isChanging}
        onPress={onOpenViewer}
        accessibilityRole='button'
        accessibilityLabel={OPEN_LABEL}
      >
        <Image
          source={{ uri }}
          contentFit='contain'
          style={styles.image}
          accessibilityLabel={OPEN_LABEL}
          onLoad={event => {
            const { height, width } = event.source
            if (width > 0 && height > 0) onImageSize({ height, width })
          }}
        />
      </Pressable>
      <IconButton
        disabled={isChanging}
        onPress={onChangeImage}
        style={styles.changeOverlay}
        accessibilityLabel={CHANGE_LABEL}
        accessibilityState={{ disabled: isChanging }}
        Icon={
          isChanging ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <Ionicons size={20} color={COLORS.white} name='swap-horizontal' />
          )
        }
      />
    </View>
  )
}
