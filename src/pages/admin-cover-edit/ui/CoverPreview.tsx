import Ionicons from '@expo/vector-icons/Ionicons'
import { Image } from 'expo-image'
import { useState } from 'react'
import { ActivityIndicator, Pressable, Text, View } from 'react-native'
import { useTheme } from 'shared/ui/theme'
import { type PixelPoint, type SamplingBuffer } from '../lib/samplingBuffer'
import { EyedropperLayer } from './EyedropperLayer'
import { styles } from './styles'

const OPEN_LABEL = 'Открыть обложку'
const CHANGE_LABEL = 'Сменить изображение'

export const CoverPreview = ({
  buffer,
  isChanging,
  isSampling,
  onChangeImage,
  onOpenViewer,
  onSampled,
  sample,
  uri,
}: {
  buffer: null | SamplingBuffer
  isChanging: boolean
  isSampling: boolean
  onChangeImage: () => void
  onOpenViewer: () => void
  onSampled: (color: string) => void
  sample: (pixel: PixelPoint) => Promise<null | string>
  uri: string
}) => {
  const { currentTheme } = useTheme()
  const [size, setSize] = useState({ height: 0, width: 0 })

  return (
    <View>
      <View
        style={[styles.imageWrapper, { backgroundColor: currentTheme.surface }]}
        onLayout={event => {
          const { height, width } = event.nativeEvent.layout
          setSize({ height, width })
        }}
      >
        <Pressable
          disabled={isSampling}
          onPress={onOpenViewer}
          accessibilityRole='button'
          accessibilityLabel={OPEN_LABEL}
        >
          <Image
            source={{ uri }}
            contentFit='contain'
            style={styles.image}
            accessibilityLabel={OPEN_LABEL}
          />
        </Pressable>
        {isSampling && buffer && size.width > 0 ? (
          <EyedropperLayer
            buffer={buffer}
            sample={sample}
            onSampled={onSampled}
            containerWidth={size.width}
            containerHeight={size.height}
          />
        ) : null}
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
            <Ionicons size={20} name='image-outline' color={currentTheme.primary} />
          )}
          <Text style={[styles.changeLabel, { color: currentTheme.text }]}>{CHANGE_LABEL}</Text>
        </Pressable>
      </View>
    </View>
  )
}
