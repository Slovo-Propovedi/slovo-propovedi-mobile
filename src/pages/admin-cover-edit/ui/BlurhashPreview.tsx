import { Image } from 'expo-image'
import { useMemo, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { blurhashToDataUri } from 'shared/lib/blurhash/blurhashPreview'
import { useTheme } from 'shared/ui/theme'
import { FullscreenOverlay } from './FullscreenOverlay'
import { styles } from './styles'

const LABEL = 'Предпросмотр BlurHash'
const OPEN_LABEL = 'Открыть предпросмотр BlurHash'
const FULLSCREEN_LABEL = 'Полноэкранный предпросмотр BlurHash'

// BlurHash preview shaped like the cover: the decoded PNG uses the cover's
// aspect ratio, and a tap opens the same rendering fullscreen.
export const BlurhashPreview = ({
  aspectRatio,
  hash,
}: {
  aspectRatio: null | number
  hash: null | string
}) => {
  const { currentTheme } = useTheme()
  const [isFullscreen, setIsFullscreen] = useState(false)
  const dataUri = useMemo(() => blurhashToDataUri(hash, aspectRatio), [aspectRatio, hash])

  if (!dataUri) return null

  return (
    <View>
      <Text style={[styles.colorRowLabel, { color: currentTheme.text }]}>{LABEL}</Text>
      <Pressable
        accessibilityRole='button'
        accessibilityLabel={OPEN_LABEL}
        onPress={() => setIsFullscreen(true)}
      >
        <Image
          contentFit='cover'
          source={{ uri: dataUri }}
          accessibilityLabel={LABEL}
          style={[styles.image, { height: 120, marginTop: 8 }]}
        />
      </Pressable>
      <FullscreenOverlay visible={isFullscreen} onClose={() => setIsFullscreen(false)}>
        <Image
          pointerEvents='none'
          contentFit='contain'
          source={{ uri: dataUri }}
          style={StyleSheet.absoluteFill}
          accessibilityLabel={FULLSCREEN_LABEL}
        />
      </FullscreenOverlay>
    </View>
  )
}
