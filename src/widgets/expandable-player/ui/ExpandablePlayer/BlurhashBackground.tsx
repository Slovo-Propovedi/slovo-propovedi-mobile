import { Image } from 'expo-image'
import { useMemo } from 'react'
import { StyleSheet } from 'react-native'
import { isValidBlurhash } from './isValidBlurhash'

// Fullscreen background layer: a blurhash image when the sermon/playlist has
// one, otherwise (and while it is absent) the theme surface color. The hash is
// validated first — a foreign value degrades to the color, never to a native
// decoder error. The source object is memoized per hash (expo-image treats a
// recreated object as a possible source change and re-requests the bitmap,
// exposing the fallback color meanwhile) and downscaling is off so a new view
// size scales the decoded bitmap instead of re-decoding it.
export const BlurhashBackground = ({
  blurhash,
  fallbackColor,
  onDisplay,
  onError,
  onLoad,
}: {
  blurhash: null | string | undefined
  fallbackColor: string
  onDisplay?: () => void
  onError?: () => void
  onLoad?: () => void
}) => {
  const validHash = isValidBlurhash(blurhash) ? blurhash : null
  const source = useMemo(
    () => (validHash ? { blurhash: validHash, height: 32, width: 32 } : null),
    [validHash],
  )

  return (
    <Image
      transition={0}
      source={source}
      onLoad={onLoad}
      onError={onError}
      contentFit='cover'
      onDisplay={onDisplay}
      allowDownscaling={false}
      style={[styles.fill, { backgroundColor: fallbackColor }]}
    />
  )
}

const styles = StyleSheet.create({
  fill: {
    ...StyleSheet.absoluteFill,
  },
})
