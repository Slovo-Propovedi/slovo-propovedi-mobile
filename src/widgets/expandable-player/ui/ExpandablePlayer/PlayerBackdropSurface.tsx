import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { BlurhashBackground } from './BlurhashBackground'
import { isValidBlurhash } from './isValidBlurhash'

// The visible backdrop of the player: the blurhash artwork stretched cover over
// its theme fallback, dimmed by the scrim. Shared by the real background layer
// and the inline queue's pinned band copy, so the two paint identical pixels
// from the same props — the band copy only has to line its frame up with the
// window (see PlaylistInlineStickyBand).
//
// Until the blurhash is actually DISPLAYED, paint nothing (neither the surface
// fallback nor the scrim): a fresh layer would otherwise show a solid slab over
// the pixels already behind it, while a transparent layer coincides with them —
// the container surface under the real backdrop, the warm real backdrop under
// the band copy that mounts on expand. The gate is onDisplay, not onLoad: a
// ready resource (cached blurhash) reports onLoad before its native image view
// paints, and revealing then would paint this view's fallbackColor slab for a
// frame. The image stays mounted at zero opacity so it decodes; a missing or
// invalid hash settles at once to the surface fallback, and a decode error
// settles it too.
const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFill,
  },
  scrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  undecoded: {
    ...StyleSheet.absoluteFill,
    opacity: 0,
  },
})

/**
 * Fills its parent with the player backdrop (blurhash artwork plus scrim).
 * @param root0 - Surface props.
 * @param root0.blurhash - Resolved artwork BlurHash of the current track.
 * @param root0.fallbackColor - Theme surface painted while there is no hash.
 */
export const PlayerBackdropSurface = ({
  blurhash,
  fallbackColor,
}: {
  blurhash: null | string | undefined
  fallbackColor: string
}) => {
  const validHash = isValidBlurhash(blurhash) ? blurhash : null
  const [paintedHash, setPaintedHash] = useState<null | string>(null)
  const isPainted = validHash === null || paintedHash === validHash
  const markPainted = () => setPaintedHash(validHash)

  return (
    <>
      <View style={isPainted ? styles.backdrop : styles.undecoded}>
        <BlurhashBackground
          blurhash={blurhash}
          onError={markPainted}
          onDisplay={markPainted}
          fallbackColor={fallbackColor}
        />
      </View>
      {isPainted && <View pointerEvents='none' style={styles.scrim} />}
    </>
  )
}
