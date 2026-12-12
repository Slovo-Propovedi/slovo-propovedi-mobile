import { StyleSheet, View } from 'react-native'
import { BlurhashBackground } from './BlurhashBackground'

// The visible backdrop of the player: the blurhash artwork stretched cover over
// its theme fallback, dimmed by the scrim. Shared by the real background layer
// and the inline queue's pinned band copy, so the two paint identical pixels
// from the same props — the band copy only has to line its frame up with the
// window (see PlaylistInlineStickyBand).
const styles = StyleSheet.create({
  scrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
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
}) => (
  <>
    <BlurhashBackground blurhash={blurhash} fallbackColor={fallbackColor} />
    <View pointerEvents='none' style={styles.scrim} />
  </>
)
