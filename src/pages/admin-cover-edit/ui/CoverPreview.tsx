import Ionicons from '@expo/vector-icons/Ionicons'
import { Image } from 'expo-image'
import { ActivityIndicator, Pressable, View } from 'react-native'
import { GlassIsland, IconButton } from 'shared/ui'
import { useTheme } from 'shared/ui/theme'
import { styles } from './styles'

const OPEN_LABEL = 'Открыть обложку'
const CHANGE_LABEL = 'Сменить изображение'
const CHANGE_ICON_SIZE = 26

/**
 * Inline cover preview of the editor: tap the image to open the fullscreen
 * viewer, or use the round glass button overlaid on the preview's top-right
 * corner to replace the image. The button is the shared `GlassIsland` recipe —
 * the same glass as the sampling islands and the fullscreen close — instead of
 * a plain translucent circle, so every floating control on the editor reads as
 * one material.
 * @param props - Image source and preview actions.
 * @param props.isChanging - Upload in flight; locks both actions and spins.
 * @param props.isLocked - Fresh cover not loaded; blocks the image change.
 * @param props.onChangeImage - Starts the pick → upload → PATCH flow.
 * @param props.onImageSize - Reports the source size for the BlurHash preview.
 * @param props.onOpenViewer - Opens the fullscreen zoom viewer.
 * @param props.uri - Current cover file URL.
 */
export const CoverPreview = ({
  isChanging,
  isLocked = false,
  onChangeImage,
  onImageSize,
  onOpenViewer,
  uri,
}: {
  isChanging: boolean
  isLocked?: boolean
  onChangeImage: () => void
  onImageSize: (size: { height: number; width: number }) => void
  onOpenViewer: () => void
  uri: string
}) => {
  const { currentTheme, isLight } = useTheme()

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
      <GlassIsland isLight={isLight} hostStyle={styles.changeOverlay}>
        <IconButton
          onPress={onChangeImage}
          disabled={isChanging || isLocked}
          accessibilityLabel={CHANGE_LABEL}
          accessibilityState={{ disabled: isChanging || isLocked }}
          Icon={
            isChanging ? (
              <ActivityIndicator color={currentTheme.icon} />
            ) : (
              <Ionicons name='swap-horizontal' size={CHANGE_ICON_SIZE} color={currentTheme.icon} />
            )
          }
        />
      </GlassIsland>
    </View>
  )
}
