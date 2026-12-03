import { Image } from 'expo-image'
import { useMemo } from 'react'
import { Text, View } from 'react-native'
import { blurhashToDataUri } from 'shared/lib/blurhash/blurhashPreview'
import { useTheme } from 'shared/ui/theme'
import { styles } from './styles'

const LABEL = 'Предпросмотр BlurHash'

export const BlurhashPreview = ({ hash }: { hash: null | string }) => {
  const { currentTheme } = useTheme()
  const dataUri = useMemo(() => blurhashToDataUri(hash), [hash])

  if (!dataUri) return null

  return (
    <View>
      <Text style={[styles.colorRowLabel, { color: currentTheme.text }]}>{LABEL}</Text>
      <Image
        contentFit='cover'
        source={{ uri: dataUri }}
        accessibilityLabel={LABEL}
        style={[styles.image, { height: 120, marginTop: 8 }]}
      />
    </View>
  )
}
