import { Image } from 'expo-image'
import { useState } from 'react'
import { type ImageStyle, type StyleProp, StyleSheet } from 'react-native'

// Locally decoded BlurHash painted under the real cover. It renders only while a
// data URI exists (the container skeleton shows until the deferred decode lands)
// and removes itself for good when the native image rejects that URI, so a broken
// data URI can never pin a broken layer. Dropping to defaults mirrors the proven
// editor path (`BlurhashPreview`): a data URI never needs its own crossfade.
export const CoverBlurhashPlaceholder = ({
  imageStyle,
  testID,
  uri,
}: {
  /** Style applied over `absoluteFill`, shared with the real cover. */
  imageStyle?: StyleProp<ImageStyle>
  /** Test id forwarded from the cover. */
  testID?: string
  /** `data:image/png;base64,…` decoded from the cover BlurHash. */
  uri: string
}) => {
  const [failedUri, setFailedUri] = useState<null | string>(null)

  if (failedUri === uri) return null

  return (
    <Image
      testID={testID}
      source={{ uri }}
      contentFit='cover'
      pointerEvents='none'
      onError={() => setFailedUri(uri)}
      style={[StyleSheet.absoluteFill, imageStyle]}
    />
  )
}
