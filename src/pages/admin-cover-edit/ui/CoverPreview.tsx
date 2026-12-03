import Ionicons from '@expo/vector-icons/Ionicons'
import { Image } from 'expo-image'
import { ActivityIndicator, Pressable, Text, View } from 'react-native'
import { useTheme } from 'shared/ui/theme'
import { styles } from './styles'

const OPEN_LABEL = 'Открыть обложку'
const CHANGE_LABEL = 'Сменить изображение'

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
    <View>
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
      </View>
      <View style={styles.buttonRow}>
        <Pressable
          disabled={isChanging}
          onPress={onChangeImage}
          accessibilityRole='button'
          accessibilityLabel={CHANGE_LABEL}
          style={[styles.changeButton, { borderColor: currentTheme.textMuted }]}
        >
          {isChanging ? (
            <ActivityIndicator color={currentTheme.primary} />
          ) : (
            <Ionicons size={20} name='swap-horizontal' color={currentTheme.primary} />
          )}
          <Text style={[styles.changeLabel, { color: currentTheme.text }]}>{CHANGE_LABEL}</Text>
        </Pressable>
      </View>
    </View>
  )
}
